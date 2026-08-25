import React, { useState } from 'react';
import LandingPage from './components/LandingPage.jsx';
import DashboardView from './components/DashboardView.jsx';
import LinesView from './components/LinesView.jsx';
import ProjectsView from './components/ProjectsView.jsx';
import ResearchersView from './components/ResearchersView.jsx';
import BudgetView from './components/BudgetView.jsx';
import PublicationsView from './components/PublicationsView.jsx';
import TransferAgreementsView from './components/TransferAgreementsView.jsx';
import ReportsView from './components/ReportsView.jsx';
import RepositoryView from './components/RepositoryView.jsx';
import DiffusionView from './components/DiffusionView.jsx';

export default function App() {
  const [role, setRole] = useState(null); // null = Landing Page
  const [view, setView] = useState('dashboard');
  const backendUrl = 'http://localhost:5000';

  const menuItems = [
    { id: 'dashboard', label: 'Inicio / Panel Control', icon: '📊', allowed: ['admin', 'director', 'scholar'] },
    { id: 'lines', label: 'Líneas de Investigación', icon: '🧬', allowed: ['admin', 'director', 'scholar'] },
    { id: 'projects', label: 'Proyectos Científicos', icon: '🔬', allowed: ['admin', 'director', 'scholar'] },
    { id: 'researchers', label: 'Investigadores y Becarios', icon: '🧑‍🔬', allowed: ['admin', 'director', 'scholar'] },
    { id: 'budget', label: 'Presupuesto y Suministros', icon: '📦', allowed: ['admin', 'director', 'scholar'] },
    { id: 'publications', label: 'Biblioteca DOI', icon: '📚', allowed: ['admin', 'director', 'scholar'] },
    { id: 'transfers', label: 'Convenios y Transferencia', icon: '🌾', allowed: ['admin', 'director', 'scholar'] },
    { id: 'reports', label: 'Reportes SENASA', icon: '📋', allowed: ['admin', 'director'] },
    { id: 'repository', label: 'Repositorio Documental', icon: '📁', allowed: ['admin', 'director', 'scholar'] },
    { id: 'diffusion', label: 'Portal de Difusión', icon: '🟢', allowed: ['admin', 'director', 'scholar', 'public'] }
  ];

  // Filter menu items by active role permissions
  const allowedMenuItems = menuItems.filter(item => item.allowed.includes(role));

  const handleSelectRole = (selectedRole) => {
    setRole(selectedRole);
    if (selectedRole === 'public') {
      setView('diffusion');
    } else {
      setView('dashboard');
    }
  };

  const handleLogout = () => {
    setRole(null);
  };

  const renderActiveView = () => {
    switch (view) {
      case 'dashboard':
        return <DashboardView setView={setView} backendUrl={backendUrl} role={role} />;
      case 'lines':
        return <LinesView backendUrl={backendUrl} role={role} />;
      case 'projects':
        return <ProjectsView backendUrl={backendUrl} role={role} />;
      case 'researchers':
        return <ResearchersView backendUrl={backendUrl} role={role} />;
      case 'budget':
        return <BudgetView backendUrl={backendUrl} role={role} />;
      case 'publications':
        return <PublicationsView backendUrl={backendUrl} role={role} />;
      case 'transfers':
        return <TransferAgreementsView backendUrl={backendUrl} role={role} />;
      case 'reports':
        return <ReportsView backendUrl={backendUrl} role={role} />;
      case 'repository':
        return <RepositoryView backendUrl={backendUrl} role={role} />;
      case 'diffusion':
        return <DiffusionView backendUrl={backendUrl} role={role} />;
      default:
        return <DashboardView setView={setView} backendUrl={backendUrl} role={role} />;
    }
  };

  // If no role is selected, render the Landing Page
  if (!role) {
    return <LandingPage onSelectRole={handleSelectRole} />;
  }

  // Render main application with sidebar navigation
  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="logo-section">
          <span className="logo-icon">🧬</span>
          <div className="logo-text">
            <h1>CIT Nexus</h1>
            <span>Portal Interno</span>
          </div>
        </div>

        {/* Current Active Role Tag */}
        <div style={{ 
          padding: '0.6rem 1rem', 
          backgroundColor: 'rgba(255,255,255,0.03)', 
          border: '1px solid var(--border-color)', 
          borderRadius: 'var(--radius-sm)',
          marginBottom: '1.5rem',
          fontSize: '0.8rem',
          textAlign: 'center'
        }}>
          <span style={{ color: 'var(--text-muted)' }}>Conectado como:</span>
          <div style={{ 
            fontWeight: 'bold', 
            marginTop: '0.2rem',
            color: role === 'admin' ? 'var(--primary)' : role === 'director' ? 'var(--secondary)' : role === 'scholar' ? 'var(--success)' : 'var(--text-main)',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            👤 {role === 'admin' ? 'Administrador' : role === 'director' ? 'Director' : role === 'scholar' ? 'Becario' : 'Visitante'}
          </div>
        </div>

        <ul className="nav-links">
          {allowedMenuItems.map(item => (
            <li key={item.id}>
              <div 
                className={`nav-link-item ${view === item.id ? 'active' : ''}`}
                onClick={() => setView(item.id)}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </div>
            </li>
          ))}
        </ul>

        {/* Logout / Switch Role */}
        <div className="sidebar-footer" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <button 
            className="btn btn-secondary" 
            onClick={handleLogout} 
            style={{ width: '100%', fontSize: '0.8rem', padding: '0.5rem', justifyContent: 'center' }}
          >
            🚪 Cerrar Sesión
          </button>
          <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
            CIT Formosa © 2026
          </div>
        </div>
      </aside>

      {/* Main Workspace content */}
      <main className="content-wrapper">
        {/* Dynamic header title explaining role constraints if public */}
        {role === 'public' && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'var(--bg-surface)', padding: '0.75rem 1.5rem', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', marginBottom: '1.5rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              🔒 Usted se encuentra en el <strong>Portal de Difusión Abierto</strong>. Para acceder a herramientas internas, inicie sesión en el portal de gestión.
            </span>
            <button className="btn btn-secondary" onClick={handleLogout} style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}>
              Volver al Portal
            </button>
          </div>
        )}
        
        {renderActiveView()}
      </main>
    </div>
  );
}
