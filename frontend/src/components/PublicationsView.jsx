import React, { useState, useEffect } from 'react';

export default function PublicationsView({ backendUrl }) {
  const [publications, setPublications] = useState([]);
  const [projects, setProjects] = useState([]);
  const [researchers, setResearchers] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);

  // Form states
  const [doiQuery, setDoiQuery] = useState('');
  const [loadingDoi, setLoadingDoi] = useState(false);
  
  const [formData, setFormData] = useState({
    title: '',
    type: 'Artículo',
    doi: '',
    authors: [],
    project_ids: '',
    publication_date: new Date().toISOString().split('T')[0],
    is_public: true
  });

  // Author sub-form
  const [selectedResearcherId, setSelectedResearcherId] = useState('');
  const [selectedRole, setSelectedRole] = useState('Co-autor');

  const loadInitialData = async () => {
    try {
      const pubRes = await fetch(`${backendUrl}/api/publications`);
      const pubData = await pubRes.json();
      setPublications(pubData);

      const projRes = await fetch(`${backendUrl}/api/projects`);
      const projData = await projRes.json();
      setProjects(projData);

      const staffRes = await fetch(`${backendUrl}/api/researchers`);
      const staffData = await staffRes.json();
      setResearchers(staffData);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, [backendUrl]);

  const handleAutocompleteDoi = async () => {
    if (!doiQuery) return;
    try {
      setLoadingDoi(true);
      const res = await fetch(`${backendUrl}/api/publications/autocomplete-doi?doi=${encodeURIComponent(doiQuery)}`);
      if (res.ok) {
        const metadata = await res.json();
        setFormData(prev => ({
          ...prev,
          title: metadata.title,
          type: metadata.type,
          doi: metadata.doi,
          publication_date: metadata.publication_date,
          authors: metadata.authors || []
        }));
      } else {
        alert('No se pudo recuperar metadatos para el DOI ingresado. Complete manualmente.');
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingDoi(false);
    }
  };

  const handleAddAuthor = () => {
    if (!selectedResearcherId) return;
    const researcher = researchers.find(r => r.id === parseInt(selectedResearcherId));
    if (!researcher) return;

    // Check if already added
    if (formData.authors.some(a => a.name === researcher.name)) return;

    setFormData(prev => ({
      ...prev,
      authors: [...prev.authors, { name: researcher.name, role: selectedRole }]
    }));
    setSelectedResearcherId('');
  };

  const handleRemoveAuthor = (name) => {
    setFormData(prev => ({
      ...prev,
      authors: prev.authors.filter(a => a.name !== name)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.authors.length === 0) {
      alert('Debe registrar al menos un autor para la publicación.');
      return;
    }

    try {
      const res = await fetch(`${backendUrl}/api/publications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        setShowAddModal(false);
        loadInitialData();
      }
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div>
      <div className="header-actions">
        <div>
          <h2 className="title-gradient">Producción y Biblioteca Científica</h2>
          <p style={{ color: 'var(--text-muted)' }}>Indexe artículos, libros y comunicaciones vinculando la autoría al CIT Formosa.</p>
        </div>
        <button className="btn btn-primary" onClick={() => {
          setFormData({
            title: '',
            type: 'Artículo',
            doi: '',
            authors: [],
            project_ids: '',
            publication_date: new Date().toISOString().split('T')[0],
            is_public: true
          });
          setDoiQuery('');
          setShowAddModal(true);
        }}>+ Registrar Publicación</button>
      </div>

      <div className="glass-card">
        <div className="panel-header">
          <h3 className="panel-title">Artículos e Investigaciones Publicadas</h3>
        </div>

        {publications.length === 0 ? (
          <p style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>No hay publicaciones científicas indexadas.</p>
        ) : (
          <table className="premium-table">
            <thead>
              <tr>
                <th>Publicación / DOI</th>
                <th>Revista / Congreso</th>
                <th>Autores y Roles</th>
                <th>Proyectos Vinculados</th>
                <th>Fecha de Publicación</th>
                <th>Visibilidad</th>
              </tr>
            </thead>
            <tbody>
              {publications.map(pub => (
                <tr key={pub.id}>
                  <td style={{ maxWidth: '350px' }}>
                    <div style={{ fontWeight: '600', color: '#fff', fontSize: '0.95rem' }}>{pub.title}</div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--primary)', display: 'block', marginTop: '0.25rem' }}>
                      🌐 DOI: {pub.doi || 'Sin registro DOI'}
                    </span>
                  </td>
                  <td>
                    <span className="badge badge-finished" style={{ fontSize: '0.7rem' }}>{pub.type}</span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                      {pub.authors.map((auth, idx) => (
                        <span key={idx} style={{ fontSize: '0.8rem', color: 'var(--text-main)' }}>
                          👤 {auth.name} <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>({auth.role})</span>
                        </span>
                      ))}
                    </div>
                  </td>
                  <td>
                    {pub.project_ids ? (
                      <span className="badge badge-active" style={{ fontSize: '0.75rem' }}>
                        🔗 Proy ID: #{pub.project_ids}
                      </span>
                    ) : (
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Producción Independiente</span>
                    )}
                  </td>
                  <td>
                    <div style={{ fontSize: '0.9rem' }}>{pub.publication_date}</div>
                  </td>
                  <td>
                    <span className={`badge ${pub.is_public ? 'badge-active' : 'badge-discontinued'}`}>
                      {pub.is_public ? 'Pública' : 'Solo Interna'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* REGISTRAR PUBLICACION MODAL */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '700px' }}>
            <div className="modal-header">
              <h3>Registrar Nueva Producción Científica</h3>
              <button className="modal-close" onClick={() => setShowAddModal(false)}>✕</button>
            </div>

            {/* DOI Autocompleter UI */}
            <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '1.25rem', marginBottom: '1.25rem' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--primary)', display: 'block', marginBottom: '0.5rem' }}>
                ⚡ Autocompletar mediante Identificador Digital (DOI)
              </label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="Ej: 10.1016/j.prevetmed.2024.105432"
                  value={doiQuery}
                  onChange={e => setDoiQuery(e.target.value)}
                  style={{ flex: 1 }}
                />
                <button type="button" className="btn btn-primary" onClick={handleAutocompleteDoi} disabled={loadingDoi}>
                  {loadingDoi ? 'Buscando...' : 'Autocompletar'}
                </button>
              </div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.35rem' }}>
                Sugerencia: Ingrese <strong>10.1016</strong> para probar la simulación de consulta en bases Scopus/Crossref.
              </span>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label>Título de la Publicación</label>
                <input 
                  type="text" 
                  className="form-control" 
                  required 
                  placeholder="Ej: Análisis bromatológico del NEA..."
                  value={formData.title}
                  onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Tipo de Publicación</label>
                  <select 
                    className="form-control"
                    value={formData.type}
                    onChange={e => setFormData(prev => ({ ...prev, type: e.target.value }))}
                  >
                    <option value="Artículo">Artículo en Revista Indexada (Paper)</option>
                    <option value="Libro">Libro Científico</option>
                    <option value="Capítulo">Capítulo de Libro</option>
                    <option value="Congreso">Comunicación Científica en Congreso</option>
                    <option value="Patente">Patente / Registro de Propiedad</option>
                  </select>
                </div>
                
                <div className="form-group">
                  <label>Identificador DOI</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="Ej: 10.1016/..."
                    value={formData.doi}
                    onChange={e => setFormData(prev => ({ ...prev, doi: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Proyecto Origen Vinculado</label>
                  <select 
                    className="form-control"
                    value={formData.project_ids}
                    onChange={e => setFormData(prev => ({ ...prev, project_ids: e.target.value }))}
                  >
                    <option value="">Ninguno / Investigación Independiente</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.code} - {p.title}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Fecha de Publicación</label>
                  <input 
                    type="date" 
                    className="form-control" 
                    required
                    value={formData.publication_date}
                    onChange={e => setFormData(prev => ({ ...prev, publication_date: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-group" style={{ flexDirection: 'row', gap: '0.5rem', alignItems: 'center' }}>
                <input 
                  type="checkbox" 
                  checked={formData.is_public}
                  onChange={e => setFormData(prev => ({ ...prev, is_public: e.target.checked }))}
                />
                <label style={{ cursor: 'pointer' }}>¿Habilitar visibilidad pública del artículo en el catálogo externo?</label>
              </div>

              {/* Authors builder */}
              <div style={{ border: '1px solid var(--border-color)', padding: '1rem', borderRadius: 'var(--radius-sm)', backgroundColor: 'rgba(0,0,0,0.1)' }}>
                <h4 style={{ fontSize: '0.85rem', color: '#fff', marginBottom: '0.5rem' }}>Cuerpo de Autoría (Investigadores del CIT)</h4>
                
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <select 
                    className="form-control" 
                    value={selectedResearcherId}
                    onChange={e => setSelectedResearcherId(e.target.value)}
                    style={{ flex: 2 }}
                  >
                    <option value="">-- Seleccionar Investigador --</option>
                    {researchers.map(r => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                  <select 
                    className="form-control" 
                    value={selectedRole}
                    onChange={e => setSelectedRole(e.target.value)}
                    style={{ flex: 1 }}
                  >
                    <option value="Autor principal">Autor principal</option>
                    <option value="Co-autor">Co-autor</option>
                    <option value="Colaborador">Colaborador</option>
                  </select>
                  <button type="button" className="btn btn-secondary" onClick={handleAddAuthor} style={{ padding: '0.5rem' }}>Añadir</button>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {formData.authors.map((auth, idx) => (
                    <span key={idx} style={{ fontSize: '0.75rem', backgroundColor: 'rgba(255,255,255,0.05)', padding: '0.2rem 0.5rem', borderRadius: '4px', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', border: '1px solid var(--border-color)' }}>
                      👤 {auth.name} ({auth.role})
                      <button type="button" onClick={() => handleRemoveAuthor(auth.name)} style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontWeight: 'bold' }}>✕</button>
                    </span>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary">Indexar Publicación</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
