import React, { useState, useEffect } from 'react';

export default function ProjectsView({ backendUrl }) {
  const [projects, setProjects] = useState([]);
  const [lines, setLines] = useState([]);
  const [researchers, setResearchers] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  
  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showMemberModal, setShowMemberModal] = useState(false);
  
  // Project detail sub-data
  const [projectMembers, setProjectMembers] = useState([]);
  const [projectActivities, setProjectActivities] = useState([]);

  // Form states
  const [projectForm, setProjectForm] = useState({
    title: '',
    line_id: '',
    code: '',
    summary: '',
    general_objective: '',
    specific_objectives: [],
    status: 'formulation',
    start_date: '',
    end_date: '',
    funding_body: '',
    director_id: ''
  });
  
  // Specific objective add
  const [newObjText, setNewObjText] = useState('');

  // Member form
  const [memberForm, setMemberForm] = useState({
    researcher_id: '',
    role: 'member',
    dedication_percentage: ''
  });
  
  // AI Overlap result
  const [aiOverlapChecked, setAiOverlapChecked] = useState(false);
  const [aiOverlapResults, setAiOverlapResults] = useState([]);

  // Fetch initial data
  const loadData = async () => {
    try {
      const projRes = await fetch(`${backendUrl}/api/projects`);
      const projData = await projRes.json();
      setProjects(projData);

      const linesRes = await fetch(`${backendUrl}/api/lines`);
      const linesData = await linesRes.json();
      setLines(linesData);

      const resRes = await fetch(`${backendUrl}/api/researchers`);
      const resData = await resRes.json();
      setResearchers(resData.filter(r => !r.is_retired)); // Active staff only
    } catch (e) {
      console.error('Error loading projects data:', e);
    }
  };

  useEffect(() => {
    loadData();
  }, [backendUrl]);

  // Load project specific details when selected
  const handleSelectProject = async (project) => {
    setSelectedProject(project);
    try {
      // Fetch members
      const memRes = await fetch(`${backendUrl}/api/project-members/project/${project.id}`);
      const memData = await memRes.json();
      setProjectMembers(memData);

      // Fetch activities
      const actRes = await fetch(`${backendUrl}/api/activities/project/${project.id}`);
      const actData = await actRes.json();
      setProjectActivities(actData);
    } catch (error) {
      console.error('Error loading project details:', error);
    }
  };

  const handleAddObjective = () => {
    if (!newObjText) return;
    const newObj = {
      id: Date.now(),
      text: newObjText,
      progress: 0
    };
    setProjectForm(prev => ({
      ...prev,
      specific_objectives: [...prev.specific_objectives, newObj]
    }));
    setNewObjText('');
  };

  const handleRemoveObjective = (id) => {
    setProjectForm(prev => ({
      ...prev,
      specific_objectives: prev.specific_objectives.filter(o => o.id !== id)
    }));
  };

  const handleCheckOverlap = async () => {
    if (!projectForm.title || !projectForm.summary) {
      alert('Por favor ingrese el título y resumen para realizar el análisis de solapamiento.');
      return;
    }
    
    try {
      const res = await fetch(`${backendUrl}/api/ai/anti-overlap`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: projectForm.title,
          summary: projectForm.summary,
          general_objective: projectForm.general_objective
        })
      });
      const data = await res.json();
      setAiOverlapResults(data);
      setAiOverlapChecked(true);
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${backendUrl}/api/projects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(projectForm)
      });
      if (res.ok) {
        setShowCreateModal(false);
        loadData();
      } else {
        const err = await res.json();
        alert(`Error: ${err.error}`);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleOpenMemberModal = () => {
    setMemberForm({
      researcher_id: '',
      role: 'member',
      dedication_percentage: ''
    });
    setShowMemberModal(true);
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${backendUrl}/api/project-members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_id: selectedProject.id,
          researcher_id: memberForm.researcher_id,
          role: memberForm.role,
          dedication_percentage: parseFloat(memberForm.dedication_percentage)
        })
      });
      
      const data = await res.json();
      if (res.ok) {
        setShowMemberModal(false);
        // Refresh selected project details
        handleSelectProject(selectedProject);
      } else {
        alert(data.error); // Display dedication error constraints returned by server
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!confirm('¿Desea remover a este investigador del equipo de trabajo?')) return;
    try {
      const res = await fetch(`${backendUrl}/api/project-members/${memberId}`, { method: 'DELETE' });
      if (res.ok) {
        handleSelectProject(selectedProject);
      }
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div>
      <div className="header-actions">
        <div>
          <h2 className="title-gradient">Gestión de Proyectos Científicos</h2>
          <p style={{ color: 'var(--text-muted)' }}>Controle y formule planes de trabajo, equipos de investigación y metas medibles.</p>
        </div>
        <button className="btn btn-primary" onClick={() => {
          setProjectForm({
            title: '',
            line_id: '',
            code: '',
            summary: '',
            general_objective: '',
            specific_objectives: [],
            status: 'formulation',
            start_date: '',
            end_date: '',
            funding_body: '',
            director_id: ''
          });
          setAiOverlapChecked(false);
          setAiOverlapResults([]);
          setShowCreateModal(true);
        }}>+ Formular Proyecto</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: selectedProject ? '1fr 1fr' : '1fr', gap: '2rem' }}>
        {/* Projects List Card */}
        <div className="glass-card">
          <div className="panel-header">
            <h3 className="panel-title">Lista de Proyectos</h3>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {projects.map(proj => (
              <div 
                key={proj.id} 
                className={`list-item-glass ${selectedProject?.id === proj.id ? 'active' : ''}`}
                onClick={() => handleSelectProject(proj)}
                style={{ 
                  cursor: 'pointer', 
                  backgroundColor: selectedProject?.id === proj.id ? 'rgba(0, 242, 254, 0.05)' : 'transparent',
                  border: selectedProject?.id === proj.id ? '1px solid var(--primary)' : '1px solid transparent',
                  padding: '1.25rem',
                  borderRadius: 'var(--radius-sm)'
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', width: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="badge badge-finished" style={{ fontSize: '0.7rem' }}>{proj.code}</span>
                    <span className={`badge badge-${proj.status}`}>{proj.status === 'execution' ? 'Ejecución' : proj.status === 'formulation' ? 'Formulación' : proj.status === 'finished' ? 'Finalizado' : 'Suspendido'}</span>
                  </div>
                  <h4 style={{ color: '#fff', fontSize: '1.05rem', fontWeight: '600' }}>{proj.title}</h4>
                  <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    <span>🧬 {proj.line_name}</span>
                    <span>🧑‍🔬 Dir: {proj.director_name}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Selected Project Detailed Panel */}
        {selectedProject && (
          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
              <div>
                <span className="badge badge-finished" style={{ marginBottom: '0.25rem' }}>{selectedProject.code}</span>
                <h3 style={{ color: '#fff', fontSize: '1.4rem' }}>{selectedProject.title}</h3>
              </div>
              <button className="btn btn-secondary" onClick={() => setSelectedProject(null)} style={{ padding: '0.4rem 0.6rem' }}>✕ Cerrar</button>
            </div>

            <div>
              <h4 style={{ fontSize: '0.9rem', color: 'var(--primary)', marginBottom: '0.5rem' }}>Resumen</h4>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: '1.5' }}>{selectedProject.summary}</p>
            </div>

            <div>
              <h4 style={{ fontSize: '0.9rem', color: 'var(--primary)', marginBottom: '0.5rem' }}>Metas y Objetivos Específicos</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {selectedProject.specific_objectives.map(obj => (
                  <div key={obj.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-main)' }}>
                      <span>🎯 {obj.text}</span>
                      <span style={{ fontWeight: 'bold' }}>{obj.progress}%</span>
                    </div>
                    <div className="progress-bar-container">
                      <div className="progress-bar" style={{ width: `${obj.progress}%` }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Project Team & Dedication */}
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <h4 style={{ fontSize: '0.9rem', color: '#fff' }}>Equipo de Investigación y Dedicación</h4>
                <button className="btn btn-secondary" onClick={handleOpenMemberModal} style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem' }}>+ Añadir Miembro</button>
              </div>

              {projectMembers.length === 0 ? (
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No hay investigadores asignados a este proyecto.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {projectMembers.map(m => (
                    <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0.8rem', backgroundColor: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)' }}>
                      <div>
                        <div style={{ fontSize: '0.9rem', fontWeight: '600', color: '#fff' }}>{m.name}</div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Rol: {m.role === 'director' ? 'Director' : m.role === 'co_director' ? 'Co-Director' : m.role === 'member' ? 'Integrante' : 'Colaborador'}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <span className="badge badge-active" style={{ fontSize: '0.75rem' }}>⌛ Dedicación: {m.dedication_percentage}%</span>
                        {m.role !== 'director' && (
                          <button onClick={() => handleRemoveMember(m.id)} style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer' }}>✕</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Workplan timeline preview */}
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.25rem' }}>
              <h4 style={{ fontSize: '0.9rem', color: '#fff', marginBottom: '0.75rem' }}>Cronograma de Actividades</h4>
              {projectActivities.length === 0 ? (
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No hay actividades cargadas en el plan de trabajo.</p>
              ) : (
                <div className="timeline">
                  {projectActivities.map(act => (
                    <div key={act.id} className="timeline-item">
                      <span className={`timeline-marker ${act.progress_percentage === 100 ? '' : 'inactive'}`}></span>
                      <div style={{ fontSize: '0.85rem', fontWeight: '600', color: '#fff' }}>{act.activity_name} (Año {act.year})</div>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Metodología: {act.methodology}</p>
                      <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.25rem', fontSize: '0.75rem', color: 'var(--primary)' }}>
                        <span>Progreso: {act.progress_percentage}%</span>
                        {act.dependencies && <span>Dependencia: Act #{act.dependencies}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* FORMULAR PROYECTO MODAL */}
      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '750px' }}>
            <div className="modal-header">
              <h3>Formular Proyecto de Investigación</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>

            <form onSubmit={handleCreateProject} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="form-row">
                <div className="form-group">
                  <label>Identificador Único (Código)</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    required 
                    placeholder="Ej: CIT-SAN-2026-03"
                    value={projectForm.code}
                    onChange={e => setProjectForm(prev => ({ ...prev, code: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label>Línea de Investigación</label>
                  <select 
                    className="form-control" 
                    required
                    value={projectForm.line_id}
                    onChange={e => setProjectForm(prev => ({ ...prev, line_id: e.target.value }))}
                  >
                    <option value="">-- Seleccionar Línea --</option>
                    {lines.map(l => (
                      <option key={l.id} value={l.id}>{l.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Título del Proyecto</label>
                <input 
                  type="text" 
                  className="form-control" 
                  required 
                  placeholder="Ej: Desarrollo de controladores biológicos de plagas hortícolas"
                  value={projectForm.title}
                  onChange={e => setProjectForm(prev => ({ ...prev, title: e.target.value }))}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Director del Proyecto (Titular)</label>
                  <select 
                    className="form-control" 
                    required
                    value={projectForm.director_id}
                    onChange={e => setProjectForm(prev => ({ ...prev, director_id: e.target.value }))}
                  >
                    <option value="">-- Seleccionar Investigador --</option>
                    {researchers.map(r => (
                      <option key={r.id} value={r.id}>{r.name} ({r.category})</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Organismo Financiador</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="Ej: SENASA, CONICET, Provincia"
                    value={projectForm.funding_body}
                    onChange={e => setProjectForm(prev => ({ ...prev, funding_body: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Fecha de Inicio</label>
                  <input 
                    type="date" 
                    className="form-control" 
                    required
                    value={projectForm.start_date}
                    onChange={e => setProjectForm(prev => ({ ...prev, start_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label>Fecha de Finalización</label>
                  <input 
                    type="date" 
                    className="form-control" 
                    required
                    value={projectForm.end_date}
                    onChange={e => setProjectForm(prev => ({ ...prev, end_date: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Objetivo General y Marco de Referencia</label>
                <textarea 
                  className="form-control" 
                  rows="3"
                  placeholder="Marco teórico y problema específico a resolver..."
                  value={projectForm.general_objective}
                  onChange={e => setProjectForm(prev => ({ ...prev, general_objective: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label>Resumen Científico</label>
                <textarea 
                  className="form-control" 
                  rows="3"
                  placeholder="Describa brevemente la hipótesis y metodología general..."
                  value={projectForm.summary}
                  onChange={e => setProjectForm(prev => ({ ...prev, summary: e.target.value }))}
                />
                
                {/* AI Anti-overlap Agent button */}
                <div style={{ marginTop: '0.5rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <button type="button" className="btn btn-secondary" onClick={handleCheckOverlap} style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem', color: 'var(--primary)', borderColor: 'var(--primary)' }}>
                    ✨ Analizar Solapamiento Científico (IA)
                  </button>
                  {aiOverlapChecked && (
                    <span style={{ fontSize: '0.8rem', color: aiOverlapResults.length > 0 ? 'var(--warning)' : 'var(--success)' }}>
                      {aiOverlapResults.length > 0 ? `⚠️ Coincidencias detectadas (${aiOverlapResults.length})` : '✅ Sin redundancia científica encontrada.'}
                    </span>
                  )}
                </div>

                {/* Overlap Results Panel */}
                {aiOverlapChecked && aiOverlapResults.length > 0 && (
                  <div style={{ marginTop: '0.75rem', padding: '1rem', backgroundColor: 'var(--warning-glow)', border: '1px solid rgba(255,145,0,0.2)', borderRadius: 'var(--radius-sm)' }}>
                    <h4 style={{ fontSize: '0.85rem', color: 'var(--warning)', marginBottom: '0.5rem' }}>Reporte de Redundancia Científica:</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {aiOverlapResults.map(r => (
                        <div key={r.projectId} style={{ fontSize: '0.8rem', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.5rem' }}>
                          <strong>{r.projectCode} - {r.projectTitle}</strong> (Coincidencia: {r.overlapPercentage}%)
                          <div style={{ color: 'var(--text-muted)' }}>{r.warning}</div>
                          <div style={{ fontStyle: 'italic', fontSize: '0.75rem', marginTop: '0.15rem' }}>Conceptos superpuestos: {r.matchedKeywords.join(', ')}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Specific Objectives creator */}
              <div style={{ border: '1px solid var(--border-color)', padding: '1rem', borderRadius: 'var(--radius-sm)', backgroundColor: 'rgba(255,255,255,0.01)' }}>
                <h4 style={{ fontSize: '0.85rem', color: '#fff', marginBottom: '0.5rem' }}>Objetivos Específicos (Hitos Medibles)</h4>
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="Ej: Aislamiento in vitro de 20 cepas de Trichoderma"
                    value={newObjText}
                    onChange={e => setNewObjText(e.target.value)}
                    style={{ flex: 1 }}
                  />
                  <button type="button" className="btn btn-secondary" onClick={handleAddObjective} style={{ padding: '0.5rem' }}>Agregar</button>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  {projectForm.specific_objectives.map((o, idx) => (
                    <div key={o.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', padding: '0.35rem', backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: '4px' }}>
                      <span>🎯 {idx + 1}. {o.text}</span>
                      <button type="button" onClick={() => handleRemoveObjective(o.id)} style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer' }}>✕</button>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary">Formular Proyecto</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AÑADIR MIEMBRO MODAL */}
      {showMemberModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Agregar Investigador al Equipo</h3>
              <button className="modal-close" onClick={() => setShowMemberModal(false)}>✕</button>
            </div>

            <form onSubmit={handleAddMember} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="form-group">
                <label>Seleccionar Investigador Activo</label>
                <select 
                  className="form-control" 
                  required
                  value={memberForm.researcher_id}
                  onChange={e => setMemberForm(prev => ({ ...prev, researcher_id: e.target.value }))}
                >
                  <option value="">-- Seleccionar --</option>
                  {researchers.map(r => (
                    <option key={r.id} value={r.id}>{r.name} ({r.discipline})</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Rol en el Proyecto</label>
                <select 
                  className="form-control" 
                  required
                  value={memberForm.role}
                  onChange={e => setMemberForm(prev => ({ ...prev, role: e.target.value }))}
                >
                  <option value="member">Integrante</option>
                  <option value="co_director">Co-Director</option>
                  <option value="collaborator">Colaborador</option>
                </select>
              </div>

              <div className="form-group">
                <label>Porcentaje (%) de Dedicación Horaria</label>
                <input 
                  type="number" 
                  className="form-control" 
                  required
                  min="1"
                  max="100"
                  placeholder="Porcentaje entre 1 y 100"
                  value={memberForm.dedication_percentage}
                  onChange={e => setMemberForm(prev => ({ ...prev, dedication_percentage: e.target.value }))}
                />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Nota: El sistema validará que la dedicación acumulada del investigador entre todos sus proyectos activos no supere el 100%.
                </span>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowMemberModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary">Registrar Dedicación</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
