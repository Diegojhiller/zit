import React, { useState, useEffect } from 'react';

export default function TransferAgreementsView({ backendUrl }) {
  const [transfers, setTransfers] = useState([]);
  const [agreements, setAgreements] = useState([]);
  const [matchingResults, setMatchingResults] = useState([]);
  const [matchingChecked, setMatchingChecked] = useState(false);
  const [loadingMatch, setLoadingMatch] = useState(false);
  const [activeTab, setActiveTab] = useState('agreements'); // 'agreements' or 'transfers'

  // Modals state
  const [showAgreementModal, setShowAgreementModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);

  // Form states
  const [agreementForm, setAgreementForm] = useState({
    title: '',
    external_entity: '',
    type: 'Cooperación',
    start_date: '',
    end_date: '',
    status: 'active',
    project_ids: ''
  });

  const [transferForm, setTransferForm] = useState({
    name: '',
    description: '',
    project_id: '',
    status: 'research',
    potential_beneficiary: '',
    responsible_id: ''
  });

  const [projects, setProjects] = useState([]);
  const [researchers, setResearchers] = useState([]);

  const loadData = async () => {
    try {
      const transRes = await fetch(`${backendUrl}/api/transfers`);
      const transData = await transRes.json();
      setTransfers(transData);

      const agreeRes = await fetch(`${backendUrl}/api/agreements`);
      const agreeData = await agreeRes.json();
      setAgreements(agreeData);

      const projRes = await fetch(`${backendUrl}/api/projects`);
      const projData = await projRes.json();
      setProjects(projData);

      const staffRes = await fetch(`${backendUrl}/api/researchers`);
      const staffData = await staffRes.json();
      setResearchers(staffData.filter(r => !r.is_retired));
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData();
  }, [backendUrl]);

  const handleCreateAgreement = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${backendUrl}/api/agreements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(agreementForm)
      });
      if (res.ok) {
        setShowAgreementModal(false);
        loadData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateTransfer = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${backendUrl}/api/transfers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...transferForm,
          project_id: transferForm.project_id ? parseInt(transferForm.project_id) : null,
          responsible_id: transferForm.responsible_id ? parseInt(transferForm.responsible_id) : null
        })
      });
      if (res.ok) {
        setShowTransferModal(false);
        loadData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRunAiMatching = async () => {
    try {
      setLoadingMatch(true);
      const res = await fetch(`${backendUrl}/api/ai/matching`);
      const data = await res.json();
      setMatchingResults(data);
      setMatchingChecked(true);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingMatch(false);
    }
  };

  return (
    <div>
      <div className="header-actions">
        <div>
          <h2 className="title-gradient">Convenios y Transferencia Tecnológica</h2>
          <p style={{ color: 'var(--text-muted)' }}>Administre alianzas institucionales y patentes/servicios listos para transferir.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={handleRunAiMatching} disabled={loadingMatch}>
            {loadingMatch ? '⏳ Analizando...' : '✨ Emparejamiento Inteligente (IA)'}
          </button>
          
          {activeTab === 'agreements' ? (
            <button className="btn btn-primary" onClick={() => {
              setAgreementForm({
                title: '',
                external_entity: '',
                type: 'Cooperación',
                start_date: '',
                end_date: '',
                status: 'active',
                project_ids: ''
              });
              setShowAgreementModal(true);
            }}>+ Registrar Convenio</button>
          ) : (
            <button className="btn btn-primary" onClick={() => {
              setTransferForm({
                name: '',
                description: '',
                project_id: '',
                status: 'research',
                potential_beneficiary: '',
                responsible_id: ''
              });
              setShowTransferModal(true);
            }}>+ Registrar Desarrollo</button>
          )}
        </div>
      </div>

      {/* Tabs selectors */}
      <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '1.5rem' }}>
        <span 
          style={{ cursor: 'pointer', fontWeight: 'bold', padding: '0.5rem 1rem', borderBottom: activeTab === 'agreements' ? '2px solid var(--primary)' : '2px solid transparent', color: activeTab === 'agreements' ? 'var(--primary)' : 'var(--text-muted)' }}
          onClick={() => setActiveTab('agreements')}
        >
          Convenios Institucionales ({agreements.length})
        </span>
        <span 
          style={{ cursor: 'pointer', fontWeight: 'bold', padding: '0.5rem 1rem', borderBottom: activeTab === 'transfers' ? '2px solid var(--primary)' : '2px solid transparent', color: activeTab === 'transfers' ? 'var(--primary)' : 'var(--text-muted)' }}
          onClick={() => setActiveTab('transfers')}
        >
          Desarrollos y Transferencias ({transfers.length})
        </span>
      </div>

      {/* AI Matching Agent panel results */}
      {matchingChecked && matchingResults.length > 0 && (
        <div className="glass-card" style={{ marginBottom: '2rem', border: '1px dashed var(--primary)', backgroundColor: 'rgba(0, 242, 254, 0.02)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h4 style={{ color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>🔮</span> Oportunidades de Vinculación y Matching Tecnológico sugeridas por la IA
            </h4>
            <button className="btn btn-secondary" onClick={() => setMatchingChecked(false)} style={{ fontSize: '0.75rem', padding: '0.3rem 0.5rem' }}>✕ Cerrar Panel</button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {matchingResults.map((match, idx) => (
              <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '1rem', padding: '1rem', borderBottom: '1px solid var(--border-color)', backgroundColor: 'rgba(255,255,255,0.01)', borderRadius: 'var(--radius-sm)' }}>
                <div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 'bold', color: '#fff' }}>
                    💡 Tecnología: &ldquo;{match.transferName}&rdquo;
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                    Alineado con convenio: <strong>{match.agreementTitle}</strong> ({match.entity})
                  </div>
                  <p style={{ fontSize: '0.85rem', fontStyle: 'italic', color: 'var(--primary)', marginTop: '0.5rem' }}>
                    {match.recommendation}
                  </p>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                    Similitud de términos: {match.matchedWords.join(', ')}
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'center' }}>
                  <span className="badge badge-active" style={{ fontSize: '0.75rem', padding: '0.5rem' }}>
                    {match.score}% Compatibilidad
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Listing tables */}
      {activeTab === 'agreements' ? (
        <div className="glass-card">
          <div className="panel-header">
            <h3 className="panel-title">Registro de Convenios y Acuerdos</h3>
          </div>
          
          <table className="premium-table">
            <thead>
              <tr>
                <th>Convenio / Acuerdo</th>
                <th>Entidad Externa</th>
                <th>Tipo</th>
                <th>Vigencia</th>
                <th>Proyectos Asociados</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {agreements.map(a => (
                <tr key={a.id}>
                  <td>
                    <div style={{ fontWeight: '600', color: '#fff' }}>{a.title}</div>
                  </td>
                  <td>
                    <div style={{ fontSize: '0.9rem' }}>{a.external_entity}</div>
                  </td>
                  <td>
                    <span className="badge badge-finished" style={{ fontSize: '0.7rem' }}>{a.type}</span>
                  </td>
                  <td style={{ fontSize: '0.85rem' }}>
                    <div>Inicio: {a.start_date}</div>
                    <div style={{ color: 'var(--text-muted)' }}>Vence: {a.end_date}</div>
                  </td>
                  <td>
                    {a.project_ids ? (
                      <span className="badge badge-active" style={{ fontSize: '0.75rem' }}>
                        ID Proy: #{a.project_ids}
                      </span>
                    ) : (
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Sin proyectos declarados</span>
                    )}
                  </td>
                  <td>
                    <span className={`badge ${a.status === 'active' ? 'badge-active' : (a.status === 'negotiating' ? 'badge-formulation' : 'badge-discontinued')}`}>
                      {a.status === 'active' ? 'Vigente' : (a.status === 'negotiating' ? 'En Negociación' : 'Vencido')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="glass-card">
          <div className="panel-header">
            <h3 className="panel-title">Desarrollos Científico-Tecnológicos Disponibles</h3>
          </div>

          <table className="premium-table">
            <thead>
              <tr>
                <th>Nombre del Desarrollo</th>
                <th>Descripción de la Innovación</th>
                <th>Proyecto Origen</th>
                <th>Beneficiario Potencial</th>
                <th>Líder Tecnológico</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {transfers.map(t => (
                <tr key={t.id}>
                  <td>
                    <div style={{ fontWeight: '600', color: '#fff' }}>{t.name}</div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Ref ID: #{t.id}</span>
                  </td>
                  <td style={{ maxWidth: '300px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    {t.description}
                  </td>
                  <td>
                    {t.project_code ? (
                      <span className="badge badge-finished" style={{ fontSize: '0.75rem' }}>{t.project_code}</span>
                    ) : (
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Transversal</span>
                    )}
                  </td>
                  <td>
                    <div style={{ fontSize: '0.9rem', fontWeight: '500' }}>{t.potential_beneficiary || 'Búsqueda Abierta'}</div>
                  </td>
                  <td>
                    <div style={{ fontSize: '0.9rem' }}>{t.responsible_name || 'No asignado'}</div>
                  </td>
                  <td>
                    <span className={`badge ${t.status === 'licensed' || t.status === 'transferred' ? 'badge-active' : (t.status === 'ready' ? 'badge-formulation' : 'badge-at_risk')}`}>
                      {t.status === 'licensed' ? 'Licenciado' : (t.status === 'transferred' ? 'Transferido' : (t.status === 'ready' ? 'Listo p/ Transferir' : 'En Investigación'))}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* NUEVO CONVENIO MODAL */}
      {showAgreementModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Registrar Convenio Institucional</h3>
              <button className="modal-close" onClick={() => setShowAgreementModal(false)}>✕</button>
            </div>

            <form onSubmit={handleCreateAgreement} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label>Título del Convenio / Acuerdo</label>
                <input 
                  type="text" 
                  className="form-control" 
                  required 
                  placeholder="Ej: Convenio Marco de Colaboración Técnica Aftosa"
                  value={agreementForm.title}
                  onChange={e => setAgreementForm(prev => ({ ...prev, title: e.target.value }))}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Entidad Externa</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    required 
                    placeholder="Ej: SENASA Formosa, Cervecería SRL"
                    value={agreementForm.external_entity}
                    onChange={e => setAgreementForm(prev => ({ ...prev, external_entity: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label>Tipo de Convenio</label>
                  <select 
                    className="form-control"
                    value={agreementForm.type}
                    onChange={e => setAgreementForm(prev => ({ ...prev, type: e.target.value }))}
                  >
                    <option value="Cooperación">Cooperación Técnica</option>
                    <option value="Financiamiento">Financiamiento Externo</option>
                    <option value="Servicio">Servicio Tecnológico de Alto Nivel (STAN)</option>
                    <option value="Transferencia">Licencia / Transferencia Tecnológica</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Fecha de Firma (Inicio)</label>
                  <input 
                    type="date" 
                    className="form-control" 
                    required
                    value={agreementForm.start_date}
                    onChange={e => setAgreementForm(prev => ({ ...prev, start_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label>Fecha de Vencimiento</label>
                  <input 
                    type="date" 
                    className="form-control" 
                    required
                    value={agreementForm.end_date}
                    onChange={e => setAgreementForm(prev => ({ ...prev, end_date: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>ID Proyecto Vinculado</label>
                  <select 
                    className="form-control"
                    value={agreementForm.project_ids}
                    onChange={e => setAgreementForm(prev => ({ ...prev, project_ids: e.target.value }))}
                  >
                    <option value="">Ninguno / Convenio General</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.code} - {p.title}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label>Estado del Convenio</label>
                  <select 
                    className="form-control"
                    value={agreementForm.status}
                    onChange={e => setAgreementForm(prev => ({ ...prev, status: e.target.value }))}
                  >
                    <option value="active">Vigente (Activo)</option>
                    <option value="negotiating">En Negociación / Firma pendiente</option>
                    <option value="expired">Vencido</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAgreementModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary">Registrar Convenio</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* NUEVO DESARROLLO / TRANSFERENCIA MODAL */}
      {showTransferModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Registrar Desarrollo o Tecnología Transferible</h3>
              <button className="modal-close" onClick={() => setShowTransferModal(false)}>✕</button>
            </div>

            <form onSubmit={handleCreateTransfer} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label>Nombre del Desarrollo / Tecnología</label>
                <input 
                  type="text" 
                  className="form-control" 
                  required 
                  placeholder="Ej: Inoculante bacteriano nativo para soja subtropical"
                  value={transferForm.name}
                  onChange={e => setTransferForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label>Descripción Científica (Problema que resuelve y valor)</label>
                <textarea 
                  className="form-control" 
                  required 
                  rows="3"
                  placeholder="Describa el principio activo, formulación o servicio..."
                  value={transferForm.description}
                  onChange={e => setTransferForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Proyecto Origen</label>
                  <select 
                    className="form-control"
                    value={transferForm.project_id}
                    onChange={e => setTransferForm(prev => ({ ...prev, project_id: e.target.value }))}
                  >
                    <option value="">Ninguno / Desarrollo Transversal</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.code} - {p.title}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label>Líder de Desarrollo (Responsable)</label>
                  <select 
                    className="form-control"
                    value={transferForm.responsible_id}
                    onChange={e => setTransferForm(prev => ({ ...prev, responsible_id: e.target.value }))}
                  >
                    <option value="">-- Seleccionar --</option>
                    {researchers.map(r => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Beneficiario Potencial / Interesado</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="Ej: Productores de Laguna Naineck, Ministerio de Producción"
                    value={transferForm.potential_beneficiary}
                    onChange={e => setTransferForm(prev => ({ ...prev, potential_beneficiary: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label>Estado de Desarrollo</label>
                  <select 
                    className="form-control"
                    value={transferForm.status}
                    onChange={e => setTransferForm(prev => ({ ...prev, status: e.target.value }))}
                  >
                    <option value="research">En Fase de Investigación</option>
                    <option value="evaluation">En Evaluación / Homologación de Campo</option>
                    <option value="ready">Listo para Transferir</option>
                    <option value="transferred">Transferido al Sector</option>
                    <option value="licensed">Licenciado con Contrato Comercial</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowTransferModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary">Registrar Desarrollo</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
