import React, { useState, useEffect } from 'react';

export default function ResearchersView({ backendUrl }) {
  const [researchers, setResearchers] = useState([]);
  const [reports, setReports] = useState([]);
  const [projects, setProjects] = useState([]);
  const [activeTab, setActiveTab] = useState('directory'); // 'directory' or 'workflow'

  // Modals state
  const [showResModal, setShowResModal] = useState(false);
  const [showScholarModal, setShowScholarModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);

  // Form states
  const [resForm, setResForm] = useState({
    name: '',
    dni: '',
    category: 'Asistente',
    discipline: '',
    orcid: '',
    cv: '',
    is_retired: false
  });

  const [scholarForm, setScholarForm] = useState({
    researcher_id: '',
    scholarship_type: 'Doctoral CONICET',
    start_date: '',
    end_date: '',
    assigned_director_id: ''
  });

  const [reportForm, setReportForm] = useState({
    project_id: '',
    scholar_id: '',
    title: '',
    content: ''
  });

  // Director review feedback state
  const [selectedReport, setSelectedReport] = useState(null);
  const [feedbackText, setFeedbackText] = useState('');

  const loadAllData = async () => {
    try {
      const resRes = await fetch(`${backendUrl}/api/researchers`);
      const resData = await resRes.json();
      setResearchers(resData);

      const repRes = await fetch(`${backendUrl}/api/progress-reports`);
      const repData = await repRes.json();
      setReports(repData);

      const projRes = await fetch(`${backendUrl}/api/projects`);
      const projData = await projRes.json();
      setProjects(projData);
    } catch (e) {
      console.error('Error loading researchers views:', e);
    }
  };

  useEffect(() => {
    loadAllData();
  }, [backendUrl]);

  const handleCreateResearcher = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${backendUrl}/api/researchers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(resForm)
      });
      if (res.ok) {
        setShowResModal(false);
        loadAllData();
      } else {
        const err = await res.json();
        alert(`Error: ${err.error}`);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleSaveScholarship = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${backendUrl}/api/scholarships`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(scholarForm)
      });
      if (res.ok) {
        setShowScholarModal(false);
        loadAllData();
      } else {
        const err = await res.json();
        alert(`Error: ${err.error}`);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${backendUrl}/api/progress-reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reportForm)
      });
      if (res.ok) {
        setShowReportModal(false);
        loadAllData();
      } else {
        const err = await res.json();
        alert(`Error: ${err.error}`);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleReviewReport = async (reportId, status) => {
    if (!feedbackText) {
      alert('Por favor ingrese una validación o comentarios de devolución antes de decidir.');
      return;
    }

    try {
      const res = await fetch(`${backendUrl}/api/progress-reports/${reportId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          feedback: feedbackText
        })
      });
      if (res.ok) {
        setSelectedReport(null);
        setFeedbackText('');
        loadAllData();
      }
    } catch (error) {
      console.error(error);
    }
  };

  const activeStaff = researchers.filter(r => !r.is_retired);

  return (
    <div>
      <div className="header-actions">
        <div>
          <h2 className="title-gradient">Investigadores y Becarios</h2>
          <p style={{ color: 'var(--text-muted)' }}>Supervise perfiles, contratos de becas, y flujos de trabajo de informes de avance.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => setActiveTab(activeTab === 'directory' ? 'workflow' : 'directory')}>
            {activeTab === 'directory' ? '📋 Ver Informes de Avance' : '👥 Ver Directorio Humano'}
          </button>
          {activeTab === 'directory' && (
            <>
              <button className="btn btn-secondary" onClick={() => {
                setScholarForm({
                  researcher_id: '',
                  scholarship_type: 'Doctoral CONICET',
                  start_date: '',
                  end_date: '',
                  assigned_director_id: ''
                });
                setShowScholarModal(true);
              }}>+ Registrar Beca</button>
              
              <button className="btn btn-primary" onClick={() => {
                setResForm({
                  name: '',
                  dni: '',
                  category: 'Asistente',
                  discipline: '',
                  orcid: '',
                  cv: '',
                  is_retired: false
                });
                setShowResModal(true);
              }}>+ Nuevo Investigador</button>
            </>
          )}
          {activeTab === 'workflow' && (
            <button className="btn btn-primary" onClick={() => {
              setReportForm({
                project_id: '',
                scholar_id: '',
                title: '',
                content: ''
              });
              setShowReportModal(true);
            }}>+ Cargar Informe Avance</button>
          )}
        </div>
      </div>

      {activeTab === 'directory' ? (
        <div className="glass-card">
          <div className="panel-header">
            <h3 className="panel-title">Directorio del Centro</h3>
          </div>

          <table className="premium-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>DNI / ORCID</th>
                <th>Categoría / Disciplina</th>
                <th>Beca / Contrato</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {researchers.map(r => (
                <tr key={r.id}>
                  <td>
                    <div style={{ fontWeight: '600', color: '#fff' }}>{r.name}</div>
                    {r.cv && <a href={`#`} style={{ fontSize: '0.75rem', color: 'var(--primary)' }}>📄 Ver CV ({r.cv})</a>}
                  </td>
                  <td>
                    <div style={{ fontSize: '0.85rem' }}>DNI: {r.dni}</div>
                    {r.orcid && <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>🔗 ORCID: {r.orcid}</span>}
                  </td>
                  <td>
                    <div style={{ fontSize: '0.9rem' }}>{r.category}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{r.discipline}</div>
                  </td>
                  <td>
                    {r.scholarship_type ? (
                      <div>
                        <div style={{ fontSize: '0.85rem', fontWeight: '500' }}>{r.scholarship_type}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Vence: {r.scholarship_end}</div>
                        {r.scholarship_director_name && (
                          <div style={{ fontSize: '0.7rem', color: 'var(--primary)' }}>Mentor: Dr. {r.scholarship_director_name}</div>
                        )}
                      </div>
                    ) : (
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Investigador de Planta</span>
                    )}
                  </td>
                  <td>
                    <span className={`badge ${r.is_retired ? 'badge-discontinued' : 'badge-active'}`}>
                      {r.is_retired ? 'Jubilado' : 'Activo'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        /* WORKFLOW TAB: Director - Becario Report Submission & Review */
        <div style={{ display: 'grid', gridTemplateColumns: selectedReport ? '1fr 1fr' : '1fr', gap: '2rem' }}>
          
          <div className="glass-card">
            <div className="panel-header">
              <h3 className="panel-title">Bandeja de Informes de Avance</h3>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {reports.map(rep => (
                <div 
                  key={rep.id} 
                  className={`list-item-glass`}
                  onClick={() => {
                    setSelectedReport(rep);
                    setFeedbackText(rep.feedback || '');
                  }}
                  style={{ 
                    cursor: 'pointer',
                    backgroundColor: selectedReport?.id === rep.id ? 'rgba(0, 242, 254, 0.05)' : 'transparent',
                    border: selectedReport?.id === rep.id ? '1px solid var(--primary)' : '1px solid transparent',
                    padding: '1.25rem',
                    borderRadius: 'var(--radius-sm)'
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', width: '100%' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="badge badge-finished" style={{ fontSize: '0.7rem' }}>{rep.project_code}</span>
                      <span className={`badge badge-${rep.status}`}>{rep.status === 'approved' ? 'Aprobado' : rep.status === 'pending' ? 'Pendiente' : 'Rechazado'}</span>
                    </div>
                    <h4 style={{ color: '#fff', fontSize: '1.05rem' }}>{rep.title}</h4>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      <span>Scholars: {rep.scholar_name}</span>
                      <span>Fecha: {rep.submission_date}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {selectedReport && (
            <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                <div>
                  <span className="badge badge-finished" style={{ marginBottom: '0.25rem' }}>{selectedReport.project_code}</span>
                  <h3 style={{ color: '#fff', fontSize: '1.25rem' }}>{selectedReport.title}</h3>
                </div>
                <button className="btn btn-secondary" onClick={() => setSelectedReport(null)} style={{ padding: '0.4rem 0.6rem' }}>✕ Cerrar</button>
              </div>

              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Becario Emisor:</div>
                <div style={{ fontSize: '0.95rem', fontWeight: '600', color: '#fff' }}>{selectedReport.scholar_name}</div>
              </div>

              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Director del Becario:</div>
                <div style={{ fontSize: '0.95rem', fontWeight: '500', color: 'var(--primary)' }}>Dr. {selectedReport.director_name || 'No asignado'}</div>
              </div>

              <div style={{ backgroundColor: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)', padding: '1rem', borderRadius: 'var(--radius-sm)' }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Detalle del Avance del Trabajo:</div>
                <p style={{ color: 'var(--text-main)', fontSize: '0.9rem', lineHeight: '1.5', whiteSpace: 'pre-wrap' }}>{selectedReport.content}</p>
              </div>

              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                <h4 style={{ fontSize: '0.85rem', color: '#fff', marginBottom: '0.5rem' }}>Evaluación del Director</h4>
                
                {selectedReport.status === 'pending' ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <textarea 
                      className="form-control" 
                      placeholder="Ingrese los comentarios técnicos de evaluación y sugerencias de mejora..."
                      value={feedbackText}
                      onChange={e => setFeedbackText(e.target.value)}
                      rows="3"
                    />
                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                      <button className="btn btn-danger" onClick={() => handleReviewReport(selectedReport.id, 'rejected')} style={{ fontSize: '0.8rem', padding: '0.5rem 1rem' }}>Rechazar / Rehacer</button>
                      <button className="btn btn-primary" onClick={() => handleReviewReport(selectedReport.id, 'approved')} style={{ fontSize: '0.8rem', padding: '0.5rem 1rem' }}>Aprobar Informe</button>
                    </div>
                  </div>
                ) : (
                  <div style={{ padding: '0.75rem', backgroundColor: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)' }}>
                    <span className={`badge badge-${selectedReport.status}`} style={{ marginBottom: '0.5rem' }}>
                      {selectedReport.status === 'approved' ? 'Aprobado' : 'Rechazado'}
                    </span>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-main)', fontStyle: 'italic' }}>
                      &ldquo;{selectedReport.feedback || 'Sin comentarios adicionales.'}&rdquo;
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* NUEVO INVESTIGADOR MODAL */}
      {showResModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Registrar Investigador o Técnico</h3>
              <button className="modal-close" onClick={() => setShowResModal(false)}>✕</button>
            </div>

            <form onSubmit={handleCreateResearcher} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label>Nombre Completo</label>
                <input 
                  type="text" 
                  className="form-control" 
                  required 
                  placeholder="Ej: Dr. Fernando Lopez"
                  value={resForm.name}
                  onChange={e => setResForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>DNI</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    required 
                    placeholder="Ej: 28.111.222"
                    value={resForm.dni}
                    onChange={e => setResForm(prev => ({ ...prev, dni: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label>Código ORCID</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="Ej: 0000-0002-XXXX-XXXX"
                    value={resForm.orcid}
                    onChange={e => setResForm(prev => ({ ...prev, orcid: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Categoría Científica</label>
                  <select 
                    className="form-control"
                    value={resForm.category}
                    onChange={e => setResForm(prev => ({ ...prev, category: e.target.value }))}
                  >
                    <option value="Principal">Investigador Principal</option>
                    <option value="Independiente">Investigador Independiente</option>
                    <option value="Adjunto">Investigador Adjunto</option>
                    <option value="Asistente">Investigador Asistente</option>
                    <option value="Becario">Becario Doctoral/Posdoc</option>
                    <option value="Tecnico">Personal Técnico / Apoyo</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Disciplina Científica</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    required
                    placeholder="Ej: Virología, Entomología"
                    value={resForm.discipline}
                    onChange={e => setResForm(prev => ({ ...prev, discipline: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Nombre Archivo CV</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="Ej: CV_Lopez_Fernando.pdf"
                  value={resForm.cv}
                  onChange={e => setResForm(prev => ({ ...prev, cv: e.target.value }))}
                />
              </div>

              <div className="form-group" style={{ flexDirection: 'row', gap: '0.5rem', alignItems: 'center' }}>
                <input 
                  type="checkbox" 
                  checked={resForm.is_retired}
                  onChange={e => setResForm(prev => ({ ...prev, is_retired: e.target.checked }))}
                />
                <label style={{ cursor: 'pointer' }}>¿El investigador se encuentra jubilado / retirado?</label>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowResModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary">Registrar Persona</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REGISTRAR BECA MODAL */}
      {showScholarModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Asignar y Configurar Beca Científica</h3>
              <button className="modal-close" onClick={() => setShowScholarModal(false)}>✕</button>
            </div>

            <form onSubmit={handleSaveScholarship} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label>Seleccionar Destinatario (Becario)</label>
                <select 
                  className="form-control" 
                  required
                  value={scholarForm.researcher_id}
                  onChange={e => setScholarForm(prev => ({ ...prev, researcher_id: e.target.value }))}
                >
                  <option value="">-- Seleccionar --</option>
                  {researchers.filter(r => r.category === 'Becario' || r.category === 'Asistente').map(r => (
                    <option key={r.id} value={r.id}>{r.name} ({r.discipline})</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Tipo de Beca</label>
                <select 
                  className="form-control"
                  value={scholarForm.scholarship_type}
                  onChange={e => setScholarForm(prev => ({ ...prev, scholarship_type: e.target.value }))}
                >
                  <option value="Doctoral CONICET">Doctoral CONICET (5 años)</option>
                  <option value="Postdoctoral CONICET">Postdoctoral CONICET (2 años)</option>
                  <option value="Provincia-CONICET (Especial)">Doctoral Cofinanciada Provincia-CONICET</option>
                  <option value="Beca de Estímulo CIT">Beca Estímulo a la Vocación Científica (EVC)</option>
                </select>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Fecha de Inicio Beca</label>
                  <input 
                    type="date" 
                    className="form-control" 
                    required
                    value={scholarForm.start_date}
                    onChange={e => setScholarForm(prev => ({ ...prev, start_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label>Fecha de Vencimiento Beca</label>
                  <input 
                    type="date" 
                    className="form-control" 
                    required
                    value={scholarForm.end_date}
                    onChange={e => setScholarForm(prev => ({ ...prev, end_date: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Director de Beca Asignado (Tutor Científico)</label>
                <select 
                  className="form-control" 
                  required
                  value={scholarForm.assigned_director_id}
                  onChange={e => setScholarForm(prev => ({ ...prev, assigned_director_id: e.target.value }))}
                >
                  <option value="">-- Seleccionar Director --</option>
                  {activeStaff.filter(r => r.category !== 'Becario' && r.category !== 'Tecnico').map(r => (
                    <option key={r.id} value={r.id}>{r.name} ({r.category})</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowScholarModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary">Registrar Beca</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CARGAR INFORME AVANCE MODAL */}
      {showReportModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Presentar Informe de Avance</h3>
              <button className="modal-close" onClick={() => setShowReportModal(false)}>✕</button>
            </div>

            <form onSubmit={handleSubmitReport} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-row">
                <div className="form-group">
                  <label>Proyecto de Origen</label>
                  <select 
                    className="form-control" 
                    required
                    value={reportForm.project_id}
                    onChange={e => setReportForm(prev => ({ ...prev, project_id: e.target.value }))}
                  >
                    <option value="">-- Seleccionar --</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.code} - {p.title}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label>Becario Remitente</label>
                  <select 
                    className="form-control" 
                    required
                    value={reportForm.scholar_id}
                    onChange={e => setReportForm(prev => ({ ...prev, scholar_id: e.target.value }))}
                  >
                    <option value="">-- Seleccionar --</option>
                    {researchers.filter(r => r.scholarship_type).map(r => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Título del Informe</label>
                <input 
                  type="text" 
                  className="form-control" 
                  required 
                  placeholder="Ej: Informe Anual de Ensayos Bromatológicos"
                  value={reportForm.title}
                  onChange={e => setReportForm(prev => ({ ...prev, title: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label>Detalle Científico-Técnico (Avance)</label>
                <textarea 
                  className="form-control" 
                  required 
                  rows="5"
                  placeholder="Describa los hitos alcanzados, metodologías ensayadas y contratiempos superados..."
                  value={reportForm.content}
                  onChange={e => setReportForm(prev => ({ ...prev, content: e.target.value }))}
                />
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowReportModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary">Enviar Informe</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
