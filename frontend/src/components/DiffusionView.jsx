import React, { useState, useEffect } from 'react';

export default function DiffusionView({ backendUrl }) {
  const [activeProjects, setActiveProjects] = useState([]);
  const [publicPublications, setPublicPublications] = useState([]);
  const [availableTransfers, setAvailableTransfers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Hardcoded diagnostic services offered by the CIT Formosa to local smallholders
  const services = [
    { id: 1, name: 'Servicio de Serología Bovino (Brucelosis)', type: 'Animal', sector: 'Sector Ganadero', description: 'Diagnóstico rápido mediante polarización de fluorescencia y Rosa de Bengala homologado por SENASA.' },
    { id: 2, name: 'Tipificación por PCR de Fitopatógenos de Banano', type: 'Vegetal', sector: 'Sector Bananero / Agrícola', description: 'Detección temprana del hongo Sigatoka Negra para contención de plagas subtropicales.' },
    { id: 3, name: 'Ensayos Bromatológicos de Alimentos Regionales', type: 'Nutrición', sector: 'Productores de Forrajes y Molinos', description: 'Simulación in vitro de digestibilidad y contenido proteico para formulación de raciones de bajo costo.' },
    { id: 4, name: 'Análisis Genético y Censos de Primates Centinelas', type: 'Ecológico', sector: 'Salud Pública / Epidemias', description: 'Monitoreo preventivo de fiebre amarilla en monos carayá para protección civil.' }
  ];

  useEffect(() => {
    async function loadPublicData() {
      try {
        setLoading(true);
        // Load projects
        const projRes = await fetch(`${backendUrl}/api/projects`);
        const projects = await projRes.json();
        setActiveProjects(projects.filter(p => p.status === 'execution'));

        // Load publications
        const pubRes = await fetch(`${backendUrl}/api/publications`);
        const publications = await pubRes.json();
        setPublicPublications(publications.filter(p => p.is_public === 1));

        // Load transfers
        const transRes = await fetch(`${backendUrl}/api/transfers`);
        const transfers = await transRes.json();
        setAvailableTransfers(transfers.filter(t => t.status === 'ready' || t.status === 'licensed'));
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }

    loadPublicData();
  }, [backendUrl]);

  if (loading) {
    return <div className="glass-card" style={{ textAlign: 'center', padding: '3rem' }}>Cargando catálogo público de difusión...</div>;
  }

  return (
    <div>
      <div className="header-actions">
        <div>
          <h2 className="title-gradient">Portal de Difusión y Vinculación Científica</h2>
          <p style={{ color: 'var(--text-muted)' }}>Acceso abierto a investigaciones, tecnologías transferibles y servicios de diagnóstico del CIT Formosa.</p>
        </div>
        <span style={{ fontSize: '0.85rem', color: 'var(--success)', fontWeight: 'bold' }}>
          🟢 Acceso Público Habilitado
        </span>
      </div>

      {/* Grid: Columns of information */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
        
        {/* Section 1: Services catalog (Problem solved: lack of awareness of CIT capabilities) */}
        <div>
          <h3 style={{ fontSize: '1.25rem', color: '#fff', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '1.25rem' }}>
            🧪 Diagnósticos y Servicios de Asistencia Científico-Tecnológica
          </h3>
          <div className="cards-grid">
            {services.map(s => (
              <div key={s.id} className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <span className="badge badge-finished" style={{ fontSize: '0.7rem', alignSelf: 'flex-start' }}>{s.sector}</span>
                <h4 style={{ color: 'var(--primary)', fontSize: '1.1rem', marginTop: '0.25rem' }}>{s.name}</h4>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', lineHeight: '1.4' }}>{s.description}</p>
                <div style={{ marginTop: 'auto', paddingTop: '0.75rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Contacto: <strong>servicios@citformosa.conicet.gov.ar</strong>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 2: Technology transfers ready */}
        <div>
          <h3 style={{ fontSize: '1.25rem', color: '#fff', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '1.25rem' }}>
            🌾 Tecnologías y Desarrollos Disponibles para Transferencia
          </h3>
          {availableTransfers.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No hay tecnologías listas para transferir archivadas actualmente.</p>
          ) : (
            <div className="cards-grid">
              {availableTransfers.map(t => (
                <div key={t.id} className="glass-card" style={{ borderLeft: '4px solid var(--success)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <span className="badge badge-active" style={{ alignSelf: 'flex-start', fontSize: '0.75rem' }}>Listo para Transferir</span>
                  <h4 style={{ color: '#fff', fontSize: '1.1rem', marginTop: '0.25rem' }}>{t.name}</h4>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', lineHeight: '1.4' }}>{t.description}</p>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-main)', marginTop: '0.5rem' }}>
                    Beneficiario Objetivo: <strong>{t.potential_beneficiary || 'Abierto a Convenios'}</strong>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 3: Outstanding research projects */}
        <div>
          <h3 style={{ fontSize: '1.25rem', color: '#fff', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '1.25rem' }}>
            🔬 Investigaciones en Curso de Impacto Provincial
          </h3>
          <div className="cards-grid">
            {activeProjects.map(p => (
              <div key={p.id} className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <span className="badge badge-formulation" style={{ fontSize: '0.7rem', alignSelf: 'flex-start' }}>Código: {p.code}</span>
                <h4 style={{ color: '#fff', fontSize: '1.1rem', marginTop: '0.25rem' }}>{p.title}</h4>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', lineHeight: '1.4' }}>{p.summary}</p>
                <div style={{ marginTop: 'auto', paddingTop: '0.5rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--primary)' }}>
                  <span>🧬 {p.line_name}</span>
                  <span>Financia: {p.funding_body}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 4: Public scientific production */}
        <div>
          <h3 style={{ fontSize: '1.25rem', color: '#fff', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '1.25rem' }}>
            📚 Biblioteca y Publicaciones de Acceso Abierto
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {publicPublications.map(pub => (
              <div key={pub.id} className="glass-card" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                  <h4 style={{ color: '#fff', fontSize: '1rem', fontWeight: '600' }}>{pub.title}</h4>
                  <span className="badge badge-finished" style={{ fontSize: '0.7rem' }}>{pub.type}</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  DOI: <a href={`https://doi.org/${pub.doi}`} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary)' }}>{pub.doi || 'En trámite'}</a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
