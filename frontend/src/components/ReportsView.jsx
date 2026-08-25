import React, { useState, useEffect } from 'react';

export default function ReportsView({ backendUrl }) {
  const [activeReportTab, setActiveReportTab] = useState('diagnostics'); // 'diagnostics' or 'establishments' or 'scholars'
  
  // Data lists
  const [summaryData, setSummaryData] = useState([]);
  const [establishmentData, setEstablishmentData] = useState([]);
  const [scholarData, setScholarData] = useState([]);
  const [rawDiagnostics, setRawDiagnostics] = useState([]);

  // Search Filter state
  const [filters, setFilters] = useState({
    year: '',
    type: '',
    location: ''
  });

  const loadReportData = async () => {
    try {
      // Load raw diagnostics
      const rawRes = await fetch(`${backendUrl}/api/diagnostics`);
      const rawData = await rawRes.json();
      setRawDiagnostics(rawData);

      // Load period summary with filters
      const queryParams = new URLSearchParams();
      if (filters.year) queryParams.append('year', filters.year);
      if (filters.type) queryParams.append('type', filters.type);
      if (filters.location) queryParams.append('location', filters.location);
      
      const summaryRes = await fetch(`${backendUrl}/api/reports/diagnostics-summary?${queryParams.toString()}`);
      const summary = await summaryRes.json();
      setSummaryData(summary);

      // Load establishment health statuses
      const estRes = await fetch(`${backendUrl}/api/reports/establishment-status`);
      const est = await estRes.json();
      setEstablishmentData(est);

      // Load active scholars list
      const schRes = await fetch(`${backendUrl}/api/reports/active-scholars`);
      const sch = await schRes.json();
      setScholarData(sch);

    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadReportData();
  }, [backendUrl, filters]);

    const exportToCSV = (data, fieldsMapping, filename) => {
      if (!data || data.length === 0) {
        alert("No hay datos para exportar.");
        return;
      }
      const headers = Object.keys(fieldsMapping);
      const keys = Object.values(fieldsMapping);
      const csvRows = [];
      csvRows.push(headers.join(','));
      for (const row of data) {
        const values = keys.map(key => {
          let val = row[key];
          if (val === undefined || val === null) val = '';
          let str = String(val);
          if (str.includes(',') || str.includes('"') || str.includes('\n')) {
            str = `"${str.replace(/"/g, '""')}"`;
          }
          return str;
        });
        csvRows.push(values.join(','));
      }
      const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + csvRows.join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };

    const handleExportDiagnostics = () => {
      exportToCSV(
        summaryData, 
        { "Año": "year_val", "Mes": "month_val", "Tipo Diagnostico": "diagnostic_type", "Resultado": "result", "Cantidad Casos": "count" },
        "diagnosticos_agrupados.csv"
      );
    };

    const handleExportRawDiagnostics = () => {
      exportToCSV(
        rawDiagnostics, 
        { "Establecimiento": "establishment_name", "Departamento": "establishment_location", "Tipo Diagnostico": "diagnostic_type", "Resultado": "result", "Fecha": "date" },
        "historial_muestreos.csv"
      );
    };

    const handleExportEstablishments = () => {
      exportToCSV(
        establishmentData,
        { "Establecimiento": "establishment_name", "Departamento": "establishment_location", "Muestreos Totales": "total_diagnostics", "Positivos": "positive_count", "Negativos": "negative_count", "Calificacion": "status" },
        "estado_ganadero_establecimientos.csv"
      );
    };

    const handleExportScholars = () => {
      exportToCSV(
        scholarData,
        { "Becario": "scholar_name", "Tipo Contrato": "scholarship_type", "Linea Asignada": "research_line_name", "Director Mentor": "director_name", "Vencimiento Beca": "end_date" },
        "becarios_activos.csv"
      );
    };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div>
      <div className="header-actions">
        <div>
          <h2 className="title-gradient">Reportes e Indicadores de Gestión</h2>
          <p style={{ color: 'var(--text-muted)' }}>Genere informes epidemiológicos oficiales para SENASA y el Ministerio de la Producción.</p>
        </div>
        <button className="btn btn-primary" onClick={handlePrint}>
          🖨️ Exportar / Imprimir Reporte
        </button>
      </div>

      {/* Report tabs navigation */}
      <div style={{ display: 'flex', gap: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '1.5rem' }}>
        <span 
          style={{ cursor: 'pointer', fontWeight: 'bold', padding: '0.5rem 1rem', borderBottom: activeReportTab === 'diagnostics' ? '2px solid var(--primary)' : '2px solid transparent', color: activeReportTab === 'diagnostics' ? 'var(--primary)' : 'var(--text-muted)' }}
          onClick={() => setActiveReportTab('diagnostics')}
        >
          🔬 Resumen de Diagnósticos por Período
        </span>
        <span 
          style={{ cursor: 'pointer', fontWeight: 'bold', padding: '0.5rem 1rem', borderBottom: activeReportTab === 'establishments' ? '2px solid var(--primary)' : '2px solid transparent', color: activeReportTab === 'establishments' ? 'var(--primary)' : 'var(--text-muted)' }}
          onClick={() => setActiveReportTab('establishments')}
        >
          🏡 Estado Ganadero de Establecimientos
        </span>
        <span 
          style={{ cursor: 'pointer', fontWeight: 'bold', padding: '0.5rem 1rem', borderBottom: activeReportTab === 'scholars' ? '2px solid var(--primary)' : '2px solid transparent', color: activeReportTab === 'scholars' ? 'var(--primary)' : 'var(--text-muted)' }}
          onClick={() => setActiveReportTab('scholars')}
        >
          🎓 Seguimiento de Becarios Activos
        </span>
      </div>

      {/* FILTER PANEL (only for diagnostics tab) */}
      {activeReportTab === 'diagnostics' && (
        <div className="glass-card" style={{ marginBottom: '1.5rem', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '1rem', alignItems: 'flex-end' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Filtrar por Año</label>
            <select 
              className="form-control"
              value={filters.year}
              onChange={e => setFilters(prev => ({ ...prev, year: e.target.value }))}
            >
              <option value="">Todos los años</option>
              <option value="2024">2024</option>
              <option value="2025">2025</option>
              <option value="2026">2026</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Tipo de Diagnóstico</label>
            <select 
              className="form-control"
              value={filters.type}
              onChange={e => setFilters(prev => ({ ...prev, type: e.target.value }))}
            >
              <option value="">Todas las enfermedades</option>
              <option value="Brucelosis">Brucelosis</option>
              <option value="Tuberculosis">Tuberculosis</option>
              <option value="Aftosa">Aftosa</option>
              <option value="Rabia">Rabia</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Departamento (Formosa)</label>
            <select 
              className="form-control"
              value={filters.location}
              onChange={e => setFilters(prev => ({ ...prev, location: e.target.value }))}
            >
              <option value="">Todas las localidades</option>
              <option value="Patiño">Patiño</option>
              <option value="Pirané">Pirané</option>
              <option value="Pilcomayo">Pilcomayo</option>
              <option value="Laishí">Laishí</option>
            </select>
          </div>

          <button className="btn btn-secondary" onClick={() => setFilters({ year: '', type: '', location: '' })} style={{ padding: '0.75rem 1rem' }}>
            Limpiar Filtros
          </button>
        </div>
      )}

      {/* REPORT CONTENT PANELS */}
      {activeReportTab === 'diagnostics' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* Aggregated Period Summary Table */}
          <div className="glass-card">
            <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 className="panel-title">Diagnósticos Agrupados (SENASA / Ministerio)</h3>
              <button className="btn btn-secondary" onClick={handleExportDiagnostics} style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>
                📥 Exportar Excel (CSV)
              </button>
            </div>
            {summaryData.length === 0 ? (
              <p style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--text-muted)' }}>No se encontraron registros con los filtros seleccionados.</p>
            ) : (
              <table className="premium-table">
                <thead>
                  <tr>
                    <th>Año / Mes</th>
                    <th>Tipo de Diagnóstico</th>
                    <th>Resultado Diagnóstico</th>
                    <th>Cantidad de Casos</th>
                  </tr>
                </thead>
                <tbody>
                  {summaryData.map((row, idx) => (
                    <tr key={idx}>
                      <td style={{ fontWeight: '600', color: '#fff' }}>{row.year_val} / Mes {row.month_val}</td>
                      <td>{row.diagnostic_type}</td>
                      <td>
                        <span className={`badge ${row.result === 'positivo' ? 'badge-danger' : 'badge-active'}`}>
                          {row.result === 'positivo' ? 'Positivo (+)' : 'Negativo (-)'}
                        </span>
                      </td>
                      <td style={{ fontWeight: 'bold' }}>{row.count} diagnósticos</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Raw diagnostic log table */}
          <div className="glass-card">
            <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 className="panel-title">Historial de Muestreos y Trazabilidad</h3>
              <button className="btn btn-secondary" onClick={handleExportRawDiagnostics} style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>
                📥 Exportar Excel (CSV)
              </button>
            </div>
            <table className="premium-table">
              <thead>
                <tr>
                  <th>Establecimiento Ganadero</th>
                  <th>Departamento</th>
                  <th>Tipo Diagnóstico</th>
                  <th>Resultado</th>
                  <th>Fecha de Control</th>
                </tr>
              </thead>
              <tbody>
                {rawDiagnostics.slice(0, 10).map(diag => (
                  <tr key={diag.id}>
                    <td><div style={{ fontWeight: '500', color: '#fff' }}>{diag.establishment_name}</div></td>
                    <td>{diag.establishment_location}</td>
                    <td>{diag.diagnostic_type}</td>
                    <td>
                      <span className={`badge ${diag.result === 'positivo' ? 'badge-danger' : 'badge-active'}`}>
                        {diag.result}
                      </span>
                    </td>
                    <td>{diag.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rawDiagnostics.length > 10 && (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '1rem' }}>
                * Mostrando los últimos 10 muestreos. Existen {rawDiagnostics.length} registros totales en la base de datos.
              </div>
            )}
          </div>
        </div>
      )}

      {activeReportTab === 'establishments' && (
        <div className="glass-card">
          <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 className="panel-title">Establecimientos Ganaderos Evaluados por el CIT</h3>
            <button className="btn btn-secondary" onClick={handleExportEstablishments} style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>
              📥 Exportar Excel (CSV)
            </button>
          </div>

          <table className="premium-table">
            <thead>
              <tr>
                <th>Establecimiento Ganadero</th>
                <th>Ubicación (Departamento)</th>
                <th>Muestreos Totales</th>
                <th>Positivos Detectados</th>
                <th>Negativos Detectados</th>
                <th>Calificación Epidemiológica</th>
              </tr>
            </thead>
            <tbody>
              {establishmentData.map((est, idx) => (
                <tr key={idx}>
                  <td>
                    <div style={{ fontWeight: '600', color: '#fff' }}>{est.establishment_name}</div>
                  </td>
                  <td>{est.establishment_location}</td>
                  <td style={{ fontWeight: 'bold' }}>{est.total_diagnostics}</td>
                  <td style={{ color: est.positive_count > 0 ? 'var(--danger)' : '#fff', fontWeight: 'bold' }}>
                    {est.positive_count}
                  </td>
                  <td>{est.negative_count}</td>
                  <td>
                    <span className={`badge ${est.positive_count > 0 ? 'badge-danger' : 'badge-active'}`}>
                      {est.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeReportTab === 'scholars' && (
        <div className="glass-card">
          <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 className="panel-title">Monitoreo de Becarios y Vencimiento de Contratos</h3>
            <button className="btn btn-secondary" onClick={handleExportScholars} style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>
              📥 Exportar Excel (CSV)
            </button>
          </div>

          <table className="premium-table">
            <thead>
              <tr>
                <th>Becario</th>
                <th>Tipo de Contrato</th>
                <th>Línea Institucional Asignada</th>
                <th>Director Asignado (Mentor)</th>
                <th>Vencimiento Beca</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {scholarData.map((s, idx) => (
                <tr key={idx}>
                  <td>
                    <div style={{ fontWeight: '600', color: '#fff' }}>{s.scholar_name}</div>
                  </td>
                  <td>
                    <span className="badge badge-finished" style={{ fontSize: '0.75rem' }}>{s.scholarship_type}</span>
                  </td>
                  <td>{s.research_line_name || 'Sin línea vinculada'}</td>
                  <td>
                    <div style={{ fontSize: '0.9rem' }}>Dr. {s.director_name}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: '600', color: 'var(--warning)' }}>{s.end_date}</div>
                  </td>
                  <td>
                    <span className="badge badge-active" style={{ fontSize: '0.75rem' }}>Beca Vigente</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
