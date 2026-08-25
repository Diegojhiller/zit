import React, { useState, useEffect } from 'react';

export default function BudgetView({ backendUrl }) {
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [budgets, setBudgets] = useState([]);
  const [supplyAlerts, setSupplyAlerts] = useState([]);

  // Modal & Form state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showCalcModal, setShowCalcModal] = useState(false);

  const [formData, setFormData] = useState({
    category: 'current',
    rubro: 'reactivos',
    detail: '',
    amount: '',
    year: new Date().getFullYear(),
    is_critical: false,
    delivery_lead_time_days: '',
    status: 'pending',
    order_date: ''
  });

  // Calculator Form state
  const [calcForm, setCalcForm] = useState({
    researchersCount: 2,
    campaignDays: 10,
    dailyRate: 15000,
    detail: 'Viáticos Campaña de Muestreo de Campo'
  });
  const [calcResult, setCalcResult] = useState(null);

  const loadProjects = async () => {
    try {
      const res = await fetch(`${backendUrl}/api/projects`);
      const data = await res.json();
      setProjects(data);
      if (data.length > 0) {
        setSelectedProjectId(data[0].id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadBudgetData = async (projectId) => {
    if (!projectId) return;
    try {
      const res = await fetch(`${backendUrl}/api/budgets/project/${projectId}`);
      const data = await res.json();
      setBudgets(data);

      // Load supply chain alerts
      const alertsRes = await fetch(`${backendUrl}/api/ai/supply-chain`);
      const alerts = await alertsRes.json();
      setSupplyAlerts(alerts.filter(a => a.projectId === parseInt(projectId)));
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadProjects();
  }, [backendUrl]);

  useEffect(() => {
    if (selectedProjectId) {
      loadBudgetData(selectedProjectId);
    }
  }, [selectedProjectId]);

  const handleCreateBudget = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${backendUrl}/api/budgets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_id: parseInt(selectedProjectId),
          ...formData,
          amount: parseFloat(formData.amount),
          year: parseInt(formData.year),
          delivery_lead_time_days: parseInt(formData.delivery_lead_time_days || 0)
        })
      });
      if (res.ok) {
        setShowAddModal(false);
        loadBudgetData(selectedProjectId);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleRunCalc = async () => {
    try {
      const res = await fetch(`${backendUrl}/api/budgets/calculate-campaign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          researchersCount: parseInt(calcForm.researchersCount),
          campaignDays: parseInt(calcForm.campaignDays),
          dailyRate: parseInt(calcForm.dailyRate)
        })
      });
      const data = await res.json();
      setCalcResult(data);
    } catch (error) {
      console.error(error);
    }
  };

  const handleAddCalcToBudget = async () => {
    if (!calcResult) return;
    try {
      const res = await fetch(`${backendUrl}/api/budgets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_id: parseInt(selectedProjectId),
          category: 'current',
          rubro: 'viajes',
          detail: `${calcForm.detail} (${calcForm.researchersCount} inv × ${calcForm.campaignDays} días)`,
          amount: calcResult.totalAmount,
          year: new Date().getFullYear(),
          is_critical: 0,
          delivery_lead_time_days: 0,
          status: 'ordered',
          order_date: new Date().toISOString().split('T')[0]
        })
      });
      if (res.ok) {
        setShowCalcModal(false);
        setCalcResult(null);
        loadBudgetData(selectedProjectId);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleDeleteBudget = async (id) => {
    if (!confirm('¿Desea eliminar esta partida presupuestaria?')) return;
    try {
      const res = await fetch(`${backendUrl}/api/budgets/${id}`, { method: 'DELETE' });
      if (res.ok) {
        loadBudgetData(selectedProjectId);
      }
    } catch (error) {
      console.error(error);
    }
  };

  // Aggregated sums
  const totalCapital = budgets.filter(b => b.category === 'capital').reduce((sum, b) => sum + b.amount, 0);
  const totalCurrent = budgets.filter(b => b.category === 'current').reduce((sum, b) => sum + b.amount, 0);
  const totalGeneral = totalCapital + totalCurrent;

  return (
    <div>
      <div className="header-actions">
        <div>
          <h2 className="title-gradient">Presupuesto y Cadena de Suministro</h2>
          <p style={{ color: 'var(--text-muted)' }}>Controle insumos críticos, viáticos de campañas y gastos consolidados por proyecto.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => {
            setCalcResult(null);
            setShowCalcModal(true);
          }}>🧮 Calculadora de Campañas</button>
          
          <button className="btn btn-primary" onClick={() => {
            setFormData({
              category: 'current',
              rubro: 'reactivos',
              detail: '',
              amount: '',
              year: new Date().getFullYear(),
              is_critical: false,
              delivery_lead_time_days: '',
              status: 'pending',
              order_date: ''
            });
            setShowAddModal(true);
          }}>+ Registrar Gasto</button>
        </div>
      </div>

      <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Seleccionar Proyecto de Análisis:</span>
        <select 
          className="form-control" 
          value={selectedProjectId}
          onChange={e => setSelectedProjectId(e.target.value)}
          style={{ width: '350px' }}
        >
          {projects.map(p => (
            <option key={p.id} value={p.id}>{p.code} - {p.title}</option>
          ))}
        </select>
      </div>

      {/* Reagent alert messages for selected project */}
      {supplyAlerts.map(alert => (
        <div key={alert.budgetId} className="alert-box">
          <span className="alert-icon">⚠️</span>
          <div className="alert-message">
            <strong>{alert.alertMessage}</strong>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              Recomendación de Compra: {alert.suggestedAction}
            </div>
          </div>
        </div>
      ))}

      {/* Budget Summary grid */}
      <div className="dashboard-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="glass-card" style={{ padding: '1.25rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Gastos de Capital</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#fff' }}>${totalCapital.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</div>
        </div>
        <div className="glass-card" style={{ padding: '1.25rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Gastos Corrientes</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#fff' }}>${totalCurrent.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</div>
        </div>
        <div className="glass-card" style={{ padding: '1.25rem', borderLeft: '3px solid var(--primary)' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--primary)' }}>Presupuesto Asignado Total</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--primary)' }}>${totalGeneral.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</div>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="glass-card">
        <div className="panel-header">
          <h3 className="panel-title">Partidas Presupuestarias y Logística</h3>
        </div>

        {budgets.length === 0 ? (
          <p style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>No hay gastos ni insumos registrados para este proyecto.</p>
        ) : (
          <table className="premium-table">
            <thead>
              <tr>
                <th>Categoría / Rubro</th>
                <th>Descripción / Detalle</th>
                <th>Monto</th>
                <th>Logística / Entrega</th>
                <th>Estado</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {budgets.map(b => (
                <tr key={b.id}>
                  <td>
                    <span className="badge badge-finished" style={{ fontSize: '0.7rem' }}>{b.category === 'capital' ? 'Capital' : 'Corriente'}</span>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.2rem', textTransform: 'capitalize' }}>{b.rubro}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: '500', color: '#fff' }}>{b.detail}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Año Presupuesto: {b.year}</div>
                  </td>
                  <td style={{ fontWeight: '600' }}>
                    ${b.amount.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                  </td>
                  <td>
                    {b.is_critical ? (
                      <div>
                        <span style={{ color: 'var(--warning)', fontSize: '0.85rem', fontWeight: 'bold' }}>⚠️ Insumo Crítico (IA)</span>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Firma: {b.order_date || 'Sin orden'} | Plazo: {b.delivery_lead_time_days} días</div>
                      </div>
                    ) : (
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Compra convencional</span>
                    )}
                  </td>
                  <td>
                    <span className={`badge badge-${b.status === 'received' ? 'active' : (b.status === 'ordered' ? 'formulation' : 'warning')}`}>
                      {b.status === 'received' ? 'Recibido' : (b.status === 'ordered' ? 'Comprado' : 'Pendiente')}
                    </span>
                  </td>
                  <td>
                    <button className="btn btn-danger" onClick={() => handleDeleteBudget(b.id)} style={{ padding: '0.35rem 0.5rem', fontSize: '0.75rem' }}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* REGISTRAR GASTO MODAL */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Registrar Item de Presupuesto</h3>
              <button className="modal-close" onClick={() => setShowAddModal(false)}>✕</button>
            </div>

            <form onSubmit={handleCreateBudget} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-row">
                <div className="form-group">
                  <label>Categoría</label>
                  <select 
                    className="form-control"
                    value={formData.category}
                    onChange={e => setFormData(prev => ({ ...prev, category: e.target.value }))}
                  >
                    <option value="current">Gastos Corrientes (Insumos, viajes, servicios)</option>
                    <option value="capital">Gastos de Capital (Equipamiento, licencias)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Rubro</label>
                  <select 
                    className="form-control"
                    value={formData.rubro}
                    onChange={e => setFormData(prev => ({ ...prev, rubro: e.target.value }))}
                  >
                    {formData.category === 'capital' ? (
                      <>
                        <option value="equipamiento">Equipamiento</option>
                        <option value="licencias">Licencias de Software</option>
                        <option value="bibliografia">Bibliografía</option>
                      </>
                    ) : (
                      <>
                        <option value="reactivos">Reactivos e Insumos</option>
                        <option value="viajes">Viajes y Viáticos</option>
                        <option value="difusion">Difusión de Resultados</option>
                        <option value="servicios">Servicios de Terceros</option>
                        <option value="otros">Otros Gastos</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Detalle / Descripción</label>
                <input 
                  type="text" 
                  className="form-control" 
                  required 
                  placeholder="Ej: Kit anticuerpos monoclonales brucela bovina"
                  value={formData.detail}
                  onChange={e => setFormData(prev => ({ ...prev, detail: e.target.value }))}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Monto Pesos ($)</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    className="form-control" 
                    required 
                    placeholder="Monto adjudicado"
                    value={formData.amount}
                    onChange={e => setFormData(prev => ({ ...prev, amount: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label>Año de Ejecución</label>
                  <input 
                    type="number" 
                    className="form-control" 
                    required 
                    value={formData.year}
                    onChange={e => setFormData(prev => ({ ...prev, year: e.target.value }))}
                  />
                </div>
              </div>

              {formData.rubro === 'reactivos' && (
                <div style={{ border: '1px solid var(--border-color)', padding: '1rem', borderRadius: 'var(--radius-sm)', backgroundColor: 'rgba(255,255,255,0.01)' }}>
                  <div className="form-group" style={{ flexDirection: 'row', gap: '0.5rem', alignItems: 'center' }}>
                    <input 
                      type="checkbox" 
                      checked={formData.is_critical}
                      onChange={e => setFormData(prev => ({ ...prev, is_critical: e.target.checked }))}
                    />
                    <label style={{ cursor: 'pointer' }}>¿Es un insumo importado/crítico de cadena de suministro?</label>
                  </div>

                  {formData.is_critical && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.5rem' }}>
                      <div className="form-row">
                        <div className="form-group">
                          <label>Plazo de Entrega Fabricante (Días)</label>
                          <input 
                            type="number" 
                            className="form-control" 
                            placeholder="Ej: 90" 
                            value={formData.delivery_lead_time_days}
                            onChange={e => setFormData(prev => ({ ...prev, delivery_lead_time_days: e.target.value }))}
                          />
                        </div>
                        <div className="form-group">
                          <label>Fecha de Pedido / Solicitud</label>
                          <input 
                            type="date" 
                            className="form-control" 
                            value={formData.order_date}
                            onChange={e => setFormData(prev => ({ ...prev, order_date: e.target.value }))}
                          />
                        </div>
                      </div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--warning)' }}>
                        El Agente Predictivo alertará si los plazos de entrega chocan con las actividades de procesamiento científico.
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div className="form-group">
                <label>Estado de Adquisición</label>
                <select 
                  className="form-control"
                  value={formData.status}
                  onChange={e => setFormData(prev => ({ ...prev, status: e.target.value }))}
                >
                  <option value="pending">Pendiente de Aprobación/Compra</option>
                  <option value="ordered">Adquirido / En Tránsito</option>
                  <option value="received">Recibido en Depósito</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary">Registrar Partida</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CALCULADORA DE CAMPAÑAS MODAL */}
      {showCalcModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Calculadora de Viáticos de Campañas</h3>
              <button className="modal-close" onClick={() => setShowCalcModal(false)}>✕</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="form-group">
                <label>Descripción de la Campaña de Campo</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={calcForm.detail}
                  onChange={e => setCalcForm(prev => ({ ...prev, detail: e.target.value }))}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Número de Investigadores</label>
                  <input 
                    type="number" 
                    className="form-control" 
                    min="1"
                    value={calcForm.researchersCount}
                    onChange={e => setCalcForm(prev => ({ ...prev, researchersCount: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label>Días de Duración</label>
                  <input 
                    type="number" 
                    className="form-control" 
                    min="1"
                    value={calcForm.campaignDays}
                    onChange={e => setCalcForm(prev => ({ ...prev, campaignDays: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Viático Diario Legal ($)</label>
                <input 
                  type="number" 
                  className="form-control" 
                  value={calcForm.dailyRate}
                  onChange={e => setCalcForm(prev => ({ ...prev, dailyRate: e.target.value }))}
                />
              </div>

              <button className="btn btn-primary" onClick={handleRunCalc} style={{ justifyContent: 'center' }}>
                🧮 Calcular Monto Legal
              </button>

              {calcResult && (
                <div style={{ padding: '1rem', backgroundColor: 'var(--primary-glow)', border: '1px solid var(--primary)', borderRadius: 'var(--radius-sm)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 'bold', textTransform: 'uppercase' }}>Fórmula de Cálculo:</div>
                  <div style={{ color: '#fff', fontSize: '0.9rem' }}>{calcResult.formula}</div>
                  <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: '600' }}>Monto Adjudicado Total:</span>
                    <span style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--primary)' }}>
                      ${calcResult.totalAmount.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  
                  <button className="btn btn-primary" onClick={handleAddCalcToBudget} style={{ marginTop: '0.5rem', width: '100%', justifyContent: 'center', fontSize: '0.85rem' }}>
                    ✍️ Adjudicar Partida a la Planilla de Viajes
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
