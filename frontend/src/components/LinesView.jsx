import React, { useState, useEffect } from 'react';

export default function LinesView({ backendUrl }) {
  const [lines, setLines] = useState([]);
  const [researchers, setResearchers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingLine, setEditingLine] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    knowledge_area: '',
    current_director_id: '',
    description: '',
    status: 'active',
    history_directors: []
  });
  
  // History director input fields
  const [newHistName, setNewHistName] = useState('');
  const [newHistYears, setNewHistYears] = useState('');

  const fetchLinesAndStaff = async () => {
    try {
      const lineRes = await fetch(`${backendUrl}/api/lines`);
      const lineData = await lineRes.json();
      setLines(lineData);

      const staffRes = await fetch(`${backendUrl}/api/researchers`);
      const staffData = await staffRes.json();
      // Only active ones can be selected as new directors
      setResearchers(staffData.filter(r => !r.is_retired));
    } catch (error) {
      console.error('Error loading lines & staff:', error);
    }
  };

  useEffect(() => {
    fetchLinesAndStaff();
  }, [backendUrl]);

  const handleOpenCreate = () => {
    setEditingLine(null);
    setFormData({
      name: '',
      knowledge_area: '',
      current_director_id: '',
      description: '',
      status: 'active',
      history_directors: []
    });
    setNewHistName('');
    setNewHistYears('');
    setShowModal(true);
  };

  const handleOpenEdit = (line) => {
    setEditingLine(line.id);
    setFormData({
      name: line.name,
      knowledge_area: line.knowledge_area,
      current_director_id: line.current_director_id || '',
      description: line.description || '',
      status: line.status,
      history_directors: line.history_directors || []
    });
    setNewHistName('');
    setNewHistYears('');
    setShowModal(true);
  };

  const handleAddHistory = () => {
    if (!newHistName || !newHistYears) return;
    setFormData(prev => ({
      ...prev,
      history_directors: [...prev.history_directors, { name: newHistName, years: newHistYears }]
    }));
    setNewHistName('');
    setNewHistYears('');
  };

  const handleRemoveHistory = (index) => {
    setFormData(prev => ({
      ...prev,
      history_directors: prev.history_directors.filter((_, idx) => idx !== index)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const url = editingLine 
      ? `${backendUrl}/api/lines/${editingLine}`
      : `${backendUrl}/api/lines`;
    const method = editingLine ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        setShowModal(false);
        fetchLinesAndStaff();
      } else {
        const err = await res.json();
        alert(`Error: ${err.error}`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('¿Está seguro de eliminar esta línea de investigación? Esta acción no se puede deshacer.')) return;
    try {
      const res = await fetch(`${backendUrl}/api/lines/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchLinesAndStaff();
      }
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div>
      <div className="header-actions">
        <div>
          <h2 className="title-gradient">Líneas de Investigación</h2>
          <p style={{ color: 'var(--text-muted)' }}>Defina y controle las directrices científicas institucionales del CIT.</p>
        </div>
        <button className="btn btn-primary" onClick={handleOpenCreate}>+ Nueva Línea</button>
      </div>

      <div className="cards-grid">
        {lines.map(line => {
          const isAtRisk = line.status === 'at_risk' || !line.current_director_id;
          return (
            <div key={line.id} className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', borderLeft: isAtRisk ? '4px solid var(--warning)' : '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <span className={`badge ${line.status === 'active' ? 'badge-active' : (line.status === 'at_risk' ? 'badge-at_risk' : 'badge-discontinued')}`}>
                  {line.status === 'active' ? 'Activa' : (line.status === 'at_risk' ? 'En Riesgo' : 'Discontinuada')}
                </span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>ID: #{line.id}</span>
              </div>

              <div>
                <h3 style={{ color: '#fff', fontSize: '1.25rem', fontWeight: '700' }}>{line.name}</h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  {line.knowledge_area}
                </span>
              </div>

              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: '1.4', flexGrow: 1 }}>
                {line.description || 'Sin descripción adicional.'}
              </p>

              {/* Successor/Director Status */}
              <div style={{ padding: '0.75rem', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Director Responsable:</div>
                <div style={{ fontSize: '0.9rem', fontWeight: '600', color: line.current_director_name ? '#fff' : 'var(--warning)' }}>
                  {line.current_director_name ? `Dr./Dra. ${line.current_director_name}` : '⚠️ Sin Director Asignado (Riesgo de Continuidad)'}
                </div>
              </div>

              {/* Associated Projects */}
              {line.associated_projects && line.associated_projects.length > 0 && (
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Proyectos Asociados:</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    {line.associated_projects.map(p => (
                      <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', padding: '0.35rem 0.5rem', borderRadius: '4px' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--primary)' }}>{p.code}</span>
                        <span style={{ fontSize: '0.75rem', color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '180px' }} title={p.title}>
                          {p.title}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Succession History */}
              {line.history_directors && line.history_directors.length > 0 && (
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Historial Directores:</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                    {line.history_directors.map((hist, idx) => (
                      <span key={idx} style={{ fontSize: '0.75rem', backgroundColor: 'rgba(255,255,255,0.05)', padding: '0.2rem 0.5rem', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.05)' }}>
                        🎓 {hist.name} ({hist.years})
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
                <button className="btn btn-secondary" onClick={() => handleOpenEdit(line)} style={{ flex: 1, padding: '0.5rem', fontSize: '0.8rem' }}>Editar</button>
                <button className="btn btn-danger" onClick={() => handleDelete(line.id)} style={{ padding: '0.5rem 0.75rem', fontSize: '0.8rem' }}>✕</button>
              </div>
            </div>
          );
        })}
      </div>

      {/* CREATE/EDIT MODAL */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{editingLine ? 'Editar Línea de Investigación' : 'Crear Línea de Investigación'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label>Nombre de la Línea</label>
                <input 
                  type="text" 
                  className="form-control" 
                  required 
                  value={formData.name} 
                  onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Ej: Sanidad Animal, Sanidad Vegetal"
                />
              </div>

              <div className="form-group">
                <label>Área de Conocimiento</label>
                <input 
                  type="text" 
                  className="form-control" 
                  required 
                  value={formData.knowledge_area} 
                  onChange={e => setFormData(prev => ({ ...prev, knowledge_area: e.target.value }))}
                  placeholder="Ej: Veterinaria, Inmunología, Agronomía"
                />
              </div>

              <div className="form-group">
                <label>Director Actual (Investigadores Activos)</label>
                <select 
                  className="form-control"
                  value={formData.current_director_id}
                  onChange={e => setFormData(prev => ({ ...prev, current_director_id: e.target.value }))}
                >
                  <option value="">-- Seleccionar Director --</option>
                  {researchers.map(r => (
                    <option key={r.id} value={r.id}>{r.name} ({r.discipline})</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Estado de la Línea</label>
                <select 
                  className="form-control"
                  value={formData.status}
                  onChange={e => setFormData(prev => ({ ...prev, status: e.target.value }))}
                >
                  <option value="active">Activa</option>
                  <option value="at_risk">En Riesgo (Sin director activo / Jubilación inminente)</option>
                  <option value="discontinued">Discontinuada</option>
                </select>
              </div>

              <div className="form-group">
                <label>Descripción y Objetivos</label>
                <textarea 
                  className="form-control" 
                  value={formData.description} 
                  onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Escriba aquí los alcances científicos de la línea..."
                />
              </div>

              {/* History Section */}
              <div style={{ border: '1px solid var(--border-color)', padding: '1rem', borderRadius: 'var(--radius-sm)', backgroundColor: 'rgba(0,0,0,0.1)' }}>
                <h4 style={{ fontSize: '0.85rem', marginBottom: '0.5rem', color: '#fff' }}>Historial de Directores (Jubilados / Anteriores)</h4>
                
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="Nombre (Ej: Dra. Gómez)" 
                    value={newHistName}
                    onChange={e => setNewHistName(e.target.value)}
                    style={{ flex: 2 }}
                  />
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="Período (Ej: 1995-2022)" 
                    value={newHistYears}
                    onChange={e => setNewHistYears(e.target.value)}
                    style={{ flex: 1 }}
                  />
                  <button type="button" className="btn btn-secondary" onClick={handleAddHistory} style={{ padding: '0.5rem' }}>Añadir</button>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {formData.history_directors.map((hist, idx) => (
                    <span key={idx} style={{ fontSize: '0.75rem', backgroundColor: 'rgba(255,255,255,0.05)', padding: '0.2rem 0.5rem', borderRadius: '4px', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      {hist.name} ({hist.years})
                      <button type="button" onClick={() => handleRemoveHistory(idx)} style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontWeight: 'bold' }}>✕</button>
                    </span>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary">{editingLine ? 'Guardar Cambios' : 'Crear Línea'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
