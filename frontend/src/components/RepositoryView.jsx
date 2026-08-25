import React, { useState, useEffect } from 'react';

export default function RepositoryView({ backendUrl }) {
  const [documents, setDocuments] = useState([]);
  const [projects, setProjects] = useState([]);
  const [agreements, setAgreements] = useState([]);
  const [showModal, setShowModal] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    doc_type: 'Informe',
    title: '',
    file_path: '',
    visibility: 'internal',
    version: 1,
    project_id: '',
    agreement_id: ''
  });

  const loadRepositoryData = async () => {
    try {
      const docRes = await fetch(`${backendUrl}/api/documents`);
      const docData = await docRes.json();
      setDocuments(docData);

      const projRes = await fetch(`${backendUrl}/api/projects`);
      const projData = await projRes.json();
      setProjects(projData);

      const agreeRes = await fetch(`${backendUrl}/api/agreements`);
      const agreeData = await agreeRes.json();
      setAgreements(agreeData);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadRepositoryData();
  }, [backendUrl]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${backendUrl}/api/documents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          version: parseInt(formData.version),
          project_id: formData.project_id ? parseInt(formData.project_id) : null,
          agreement_id: formData.agreement_id ? parseInt(formData.agreement_id) : null
        })
      });
      if (res.ok) {
        setShowModal(false);
        loadRepositoryData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div>
      <div className="header-actions">
        <div>
          <h2 className="title-gradient">Repositorio Documental Científico</h2>
          <p style={{ color: 'var(--text-muted)' }}>Almacene y controle las versiones de informes técnicos, convenios firmados y protocolos.</p>
        </div>
        <button className="btn btn-primary" onClick={() => {
          setFormData({
            doc_type: 'Informe',
            title: '',
            file_path: '',
            visibility: 'internal',
            version: 1,
            project_id: '',
            agreement_id: ''
          });
          setShowModal(true);
        }}>+ Archivar Documento</button>
      </div>

      <div className="glass-card">
        <div className="panel-header">
          <h3 className="panel-title">Documentación Institucional Archiva</h3>
        </div>

        {documents.length === 0 ? (
          <p style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>No hay documentos archivados en el repositorio.</p>
        ) : (
          <table className="premium-table">
            <thead>
              <tr>
                <th>Tipo</th>
                <th>Nombre del Documento / Archivo</th>
                <th>Vínculo del Sistema</th>
                <th>Versión</th>
                <th>Fecha Carga</th>
                <th>Nivel Acceso</th>
              </tr>
            </thead>
            <tbody>
              {documents.map(doc => (
                <tr key={doc.id}>
                  <td>
                    <span className="badge badge-finished" style={{ fontSize: '0.75rem' }}>{doc.doc_type}</span>
                  </td>
                  <td>
                    <div style={{ fontWeight: '600', color: '#fff' }}>{doc.title}</div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--primary)', display: 'block', marginTop: '0.2rem' }}>
                      📁 {doc.file_path}
                    </span>
                  </td>
                  <td>
                    {doc.project_code ? (
                      <span className="badge badge-active" style={{ fontSize: '0.7rem' }}>Proy: {doc.project_code}</span>
                    ) : doc.agreement_title ? (
                      <span className="badge badge-finished" style={{ fontSize: '0.7rem' }}>Conv: {doc.agreement_title.slice(0, 20)}...</span>
                    ) : (
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>General CIT</span>
                    )}
                  </td>
                  <td>
                    <span className="badge badge-formulation" style={{ fontSize: '0.75rem' }}>v{doc.version}</span>
                  </td>
                  <td>
                    <div style={{ fontSize: '0.9rem' }}>{doc.upload_date}</div>
                  </td>
                  <td>
                    <span className={`badge ${doc.visibility === 'public' ? 'badge-active' : (doc.visibility === 'restricted' ? 'badge-at_risk' : 'badge-danger')}`}>
                      {doc.visibility === 'public' ? 'Público' : (doc.visibility === 'restricted' ? 'Restringido' : 'Interno')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* ARCHIVAR DOCUMENTO MODAL */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Archivar Documento en el Repositorio</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label>Título del Documento</label>
                <input 
                  type="text" 
                  className="form-control" 
                  required 
                  placeholder="Ej: Protocolo de Extracción de ADN Bovino"
                  value={formData.title}
                  onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Tipo de Documentación</label>
                  <select 
                    className="form-control"
                    value={formData.doc_type}
                    onChange={e => setFormData(prev => ({ ...prev, doc_type: e.target.value }))}
                  >
                    <option value="Informe">Informe Técnico</option>
                    <option value="Plan de trabajo">Plan de Trabajo / Operativo</option>
                    <option value="Protocolo">Protocolo de Laboratorio</option>
                    <option value="Contrato">Contrato / Acuerdo Legal</option>
                    <option value="Publicación">Publicación Científica Relacionada</option>
                  </select>
                </div>
                
                <div className="form-group">
                  <label>Número de Versión</label>
                  <input 
                    type="number" 
                    className="form-control" 
                    required 
                    min="1"
                    value={formData.version}
                    onChange={e => setFormData(prev => ({ ...prev, version: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Ruta Física del Archivo</label>
                <input 
                  type="text" 
                  className="form-control" 
                  required 
                  placeholder="Ej: protocols/extraccion_adn_v1.pdf"
                  value={formData.file_path}
                  onChange={e => setFormData(prev => ({ ...prev, file_path: e.target.value }))}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Proyecto de Investigación Relacionado (Opcional)</label>
                  <select 
                    className="form-control"
                    value={formData.project_id}
                    onChange={e => setFormData(prev => ({ ...prev, project_id: e.target.value }))}
                  >
                    <option value="">Ninguno</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.code} - {p.title}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label>Convenio Relacionado (Opcional)</label>
                  <select 
                    className="form-control"
                    value={formData.agreement_id}
                    onChange={e => setFormData(prev => ({ ...prev, agreement_id: e.target.value }))}
                  >
                    <option value="">Ninguno</option>
                    {agreements.map(a => (
                      <option key={a.id} value={a.id}>{a.title}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Nivel de Visibilidad y Acceso</label>
                <select 
                  className="form-control"
                  value={formData.visibility}
                  onChange={e => setFormData(prev => ({ ...prev, visibility: e.target.value }))}
                >
                  <option value="internal">Solo Interno (Investigadores del CIT)</option>
                  <option value="restricted">Restringido (Autoridades y Directores)</option>
                  <option value="public">Público (Visible en la web de Difusión)</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary">Archivar Documento</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
